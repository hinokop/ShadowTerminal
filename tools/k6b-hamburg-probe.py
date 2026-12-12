#!/usr/bin/env python3
"""K6-0: bounded public LGV service qualification; no application or user data."""
import hashlib
import json
import math
import pathlib
import re
import struct
import subprocess
import tempfile
import time
import urllib.parse
import xml.etree.ElementTree as ET

BASE = "https://geodienste.hamburg.de/wms_dop_zeitreihe_unbelaubt"
LAYER = "dop_zeitreihe_unbelaubt"
OUT = pathlib.Path("hh-probe-report")
MAX = 2 * 1024 * 1024

def local(tag):
    return tag.rsplit("}", 1)[-1]

def children(node, name):
    return [c for c in node if local(c.tag) == name]

def value(node, name):
    return next(((c.text or "").strip() for c in children(node, name)), "")

def request(params):
    url = BASE + "?" + urllib.parse.urlencode(params)
    with tempfile.TemporaryDirectory() as td:
        body = pathlib.Path(td) / "body"
        headers = pathlib.Path(td) / "headers"
        start = time.monotonic()
        result = subprocess.run(
            ["curl", "--silent", "--show-error", "--proto", "=https",
             "--connect-timeout", "6", "--max-time", "18",
             "--max-filesize", str(MAX), "--header", "Origin: null",
             "--header", "Accept: */*", "--output", str(body),
             "--dump-header", str(headers), "--write-out", "%{http_code}", url],
            capture_output=True, text=True, timeout=22, check=False,
        )
        meta = {"curl_exit": result.returncode, "http": result.stdout.strip(),
                "elapsed_ms": round((time.monotonic()-start)*1000)}
        allowed = {"content-type", "access-control-allow-origin", "cache-control", "content-length"}
        for line in headers.read_text(errors="replace").splitlines() if headers.exists() else []:
            if line.startswith("HTTP/"):
                for k in allowed:
                    meta.pop(k, None)
            elif ":" in line:
                k, v = line.split(":", 1)
                if k.lower() in allowed:
                    meta[k.lower()] = v.strip()[:300]
        raw = body.read_bytes() if body.exists() and body.stat().st_size <= MAX else b""
        meta["bytes"] = len(raw)
        meta["sha256"] = hashlib.sha256(raw).hexdigest() if raw else None
        return meta, raw

def describe(raw):
    if re.search(br"<!\s*(?:DOCTYPE|ENTITY)", raw, re.I):
        raise ValueError("DTD/entity declaration refused")
    root = ET.fromstring(raw)
    if local(root.tag) != "WMS_Capabilities" or root.get("version") != "1.3.0":
        raise ValueError("expected WMS 1.3.0 Capabilities")
    service = children(root, "Service")[0]
    capability = children(root, "Capability")[0]
    req = children(capability, "Request")[0]
    getmap = children(req, "GetMap")[0]
    formats = [c.text.strip() for c in children(getmap, "Format") if c.text]
    found = []
    def visit(node, inherited_crs, inherited_dim, parent_name=None):
        crs = inherited_crs | {v for c in children(node, "CRS") for v in (c.text or "").split()}
        dims = dict(inherited_dim)
        for c in children(node, "Dimension") + children(node, "Extent"):
            name = c.get("name", "").lower()
            if name:
                dims[name] = {"values": (c.text or "").strip(), "attributes": dict(c.attrib)}
        if value(node, "Name") == LAYER:
            found.append({"name": LAYER, "title": value(node, "Title"),
                          "crs": sorted(crs), "time": dims.get("time"),
                          "parent_name": parent_name,
                          "children": [value(c, "Name") for c in children(node, "Layer")]})
        for child in children(node, "Layer"):
            visit(child, crs, dims, value(node, "Name"))
    for node in children(capability, "Layer"):
        visit(node, set(), {})
    return {"version": root.get("version"), "service_title": value(service, "Title"),
            "fees": value(service, "Fees"), "access_constraints": value(service, "AccessConstraints"),
            "formats": formats, "matching_layers": found}

def select_layer(contract):
    matches = contract["matching_layers"]
    leaves = [v for v in matches if not v["children"]]
    groups = [v for v in matches if v["children"]]
    # Accept only one leaf, either unambiguous or directly nested in the
    # observed same-named one-child wrapper. No arbitrary layer selection.
    if len(leaves) != 1:
        return None
    leaf = leaves[0]
    if groups and not (len(groups) == 1 and len(matches) == 2
                       and groups[0]["children"] == [LAYER]
                       and groups[0]["time"] is None
                       and leaf["parent_name"] == LAYER):
        return None
    if "EPSG:3857" not in leaf["crs"] or "image/png" not in contract["formats"]:
        return None
    return leaf

def select_time(dim, year=2026):
    if not dim:
        return None
    attrs = dim.get("attributes", {})
    if attrs.get("units") != "ISO8601" or attrs.get("nearestValue") != "0":
        return None
    tokens = [x.strip() for x in dim.get("values", "").split(",")]
    # Explicit annual ISO8601 periods only: never infer a date from the
    # default or interpolate a nonannual interval. Keep the requested
    # year fixed even when the provider adds later years.
    if year not in (2025, 2026):
        return None
    if str(year) in tokens:
        return str(year)
    for token in tokens:
        m = re.fullmatch(r"(\d{4})/(\d{4})/P1Y", token)
        if m and int(m[1]) <= year <= int(m[2]):
            return str(year)
    exact = {x for x in tokens if re.fullmatch(str(year) + r"-\d{2}-\d{2}", x)}
    return next(iter(exact)) if len(exact) == 1 else None

def self_test():
    dim = {"values": "2001/2026/P1Y", "attributes": {"units": "ISO8601", "nearestValue": "0", "default": "2026"}}
    leaf = {"name": LAYER, "parent_name": LAYER, "children": [], "time": dim, "crs": ["EPSG:3857"]}
    group = {"name": LAYER, "children": [LAYER], "time": None}
    contract = {"matching_layers": [group, leaf], "formats": ["image/png"]}
    assert select_layer(contract) is leaf
    assert select_layer({**contract, "matching_layers": [leaf]}) is leaf
    assert select_layer({**contract, "matching_layers": [group, leaf, leaf]}) is None
    assert select_layer({**contract, "matching_layers": [{**group, "children": [LAYER, "other"]}, leaf]}) is None
    assert select_layer({**contract, "matching_layers": [group, {**leaf, "parent_name": "other"}]}) is None
    assert select_time(dim) == "2026"
    assert select_time({**dim, "values": "2001/2025/P1Y"}) is None
    assert select_time({**dim, "values": "2001/2026/P2Y"}) is None
    assert select_time({**dim, "values": "2026"}) == "2026"
    assert select_time({**dim, "attributes": {**dim["attributes"], "nearestValue": "1"}}) is None
    assert select_time({**dim, "values": "2026-03-01,2026-04-01"}) is None
    assert select_time(None) is None
    assert select_time(dim, 2025) == "2025"
    assert select_time(dim, 2023) is None
    assert select_time({**dim, "values": "2026"}, 2025) is None
    print("K6b: 15 offline layer/time selection assertions passed")

def bbox(lon, lat, zoom):
    world = 20037508.342789244
    n = 2 ** zoom
    x = math.floor((lon+180)/360*n)
    y = math.floor((1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n)
    g = 2*world/n
    return ",".join(f"{v:.6f}" for v in [-world+x*g, world-(y+1)*g, -world+(x+1)*g, world-y*g])

def image_meta(raw):
    if raw[:8] == b"\x89PNG\r\n\x1a\n" and len(raw) >= 24 and raw[12:16] == b"IHDR":
        return {"signature": "PNG", "dimensions": list(struct.unpack(">II", raw[16:24]))}
    if raw.lstrip().startswith(b"<"):
        return {"signature": "XML or HTML"}
    return {"signature": "other"}

def run(report):
    meta, raw = request({"Service": "WMS", "Version": "1.3.0", "Request": "GetCapabilities"})
    report["capabilities"] = meta
    if meta["curl_exit"] != 0 or meta["http"] != "200" or not raw:
        report["status"] = "capabilities_unavailable"
        return
    (OUT / "capabilities.xml").write_bytes(raw)
    contract = describe(raw)
    report["contract"] = contract
    leaf = select_layer(contract)
    if leaf is None:
        report["status"] = "contract_unconfirmed"
        return
    chosen = select_time(leaf["time"])
    if not chosen:
        report["status"] = "time_unconfirmed"
        return
    report["time_value"] = chosen
    params = {"service": "WMS", "version": "1.3.0", "request": "GetMap",
              "layers": LAYER, "styles": "", "crs": "EPSG:3857",
              "bbox": bbox(10.001, 53.546, 17), "width": "256", "height": "256",
              "format": "image/png", "transparent": "true", "time": chosen}
    good, raw = request(params)
    report["tile"] = {**good, **image_meta(raw), "zoom": 17, "bbox": params["bbox"]}
    if (good["curl_exit"] != 0 or good["http"] != "200"
            or good.get("content-type", "").split(";")[0].strip().lower() != "image/png"
            or good.get("access-control-allow-origin") != "*"
            or image_meta(raw).get("dimensions") != [256, 256]):
        report["status"] = "tile_unconfirmed"
        return
    # Compare two explicitly available open year slices. The preceding
    # diagnostic demonstrated silent fallback for invalid TIME=2099.
    # Do not request closed 2023 imagery or repeat the invalid request.
    control = select_time(leaf["time"], 2025)
    if not control:
        report["status"] = "control_year_unconfirmed"
        return
    other_meta, other = request({**params, "time": control})
    report["control_2025"] = {**other_meta, **image_meta(other),
                              "time_value": control,
                              "identical_to_2026": bool(other and other == raw)}
    valid_control = (other_meta["curl_exit"] == 0 and other_meta["http"] == "200"
                     and other_meta.get("content-type", "").split(";")[0].strip().lower() == "image/png"
                     and other_meta.get("access-control-allow-origin") == "*"
                     and image_meta(other).get("dimensions") == [256, 256])
    if not valid_control:
        report["status"] = "control_tile_unconfirmed"
    elif other == raw:
        report["status"] = "valid_years_indistinguishable"
    else:
        report["status"] = "valid_years_distinct"
    # This status is not a license/visual/CORS/browser acceptance decision.

def main():
    self_test()
    OUT.mkdir(exist_ok=True)
    report = {"endpoint": BASE, "origin": "null", "max_requests": 3,
              "max_bytes_per_response": MAX}
    try:
        run(report)
    except Exception as exc:
        report["status"] = "probe_error"
        report["error_type"] = type(exc).__name__
        report["error"] = str(exc)[:300]
    data = json.dumps(report, ensure_ascii=False, indent=2)
    (OUT / "report.json").write_text(data + "\n", encoding="utf-8")
    print(data)

if __name__ == "__main__":
    main()
