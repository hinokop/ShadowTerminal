'use strict';
/* Ortsverzeichnis Deutschland, erzeugt von tools/gen-orte-de.py; nicht von Hand ändern. Daten: GeoNames (https://www.geonames.org), CC BY 4.0, bearbeitet.
   Je Zeile: Name | Land | Nummer des Kreises (* kreisfreie Stadt) | Breite x 1000 | Länge x 1000 | Einwohner / 100 (leer: unbekannt) | n Kreis genähert, t Ortsteil (Kreis genähert); größte zuerst */
const ORTE_DE = { stand: "2027-01-01", kreise: ["Ahrweiler", "Aichach-Friedberg", "Alb-Donau-Kreis", "Altenburger Land", "Altenkirchen", "Altmarkkreis Salzwedel", "Altötting", "Alzey-Worms", "Amberg", "Amberg-Sulzbach", "Ammerland", "Anhalt-Bitterfeld", "Ansbach", "Aschaffenburg", "Augsburg", "Aurich", "Bad Dürkheim", "Bad Kissingen", "Bad Kreuznach", "Bad Tölz-Wolfratshausen", "Baden-Baden", "Bamberg", "Barnim", "Bautzen", "Bayreuth", "Berchtesgadener Land", "Bergstraße", "Berlin*", "Bernkastel-Wittlich", "Biberach", "Bielefeld*", "Birkenfeld", "Bochum*", "Bodenseekreis", "Bonn*", "Borken", "Bottrop*", "Brandenburg an der Havel*", "Braunschweig*", "Breisgau-Hochschwarzwald", "Bremen*", "Bremerhaven*", "Burgenlandkreis", "Böblingen", "Börde", "Calw", "Celle", "Cham", "Chemnitz*", "Cloppenburg", "Coburg", "Cochem-Zell", "Coesfeld", "Cottbus*", "Cuxhaven", "Dachau", "Dahme-Spreewald", "Darmstadt*", "Darmstadt-Dieburg", "Deggendorf", "Delmenhorst*", "Dessau-Roßlau", "Diepholz", "Dillingen an der Donau", "Dingolfing-Landau", "Donau-Ries", "Donnersbergkreis", "Dortmund*", "Dresden*", "Duisburg*", "Düren", "Düsseldorf*", "Ebersberg", "Eichsfeld", "Eichstätt", "Eifelkreis Bitburg-Prüm", "Elbe-Elster", "Emden*", "Emmendingen", "Emsland", "Ennepe-Ruhr-Kreis", "Enzkreis", "Erding", "Erfurt*", "Erlangen*", "Erlangen-Höchstadt", "Erzgebirgskreis", "Essen*", "Esslingen", "Euskirchen", "Flensburg*", "Forchheim", "Frankenthal (Pfalz)*", "Frankfurt (Oder)", "Frankfurt am Main*", "Freiburg im Breisgau", "Freising", "Freudenstadt", "Freyung-Grafenau", "Friesland", "Fulda", "Fürstenfeldbruck", "Fürth", "Garmisch-Partenkirchen", "Gelsenkirchen*", "Gera*", "Germersheim", "Gießen", "Gifhorn", "Goslar", "Gotha", "Grafschaft Bentheim", "Greiz", "Groß-Gerau", "Göppingen", "Görlitz", "Göttingen", "Günzburg", "Gütersloh", "Hagen*", "Halle*", "Hamburg*", "Hameln-Pyrmont", "Hamm*", "Harburg", "Harz", "Havelland", "Haßberge", "Heidekreis", "Heidelberg", "Heidenheim", "Heilbronn", "Helmstedt", "Herford", "Herne*", "Hersfeld-Rotenburg", "Hildburghausen", "Hildesheim", "Hochsauerlandkreis", "Hochtaunuskreis", "Hof", "Hohenlohekreis", "Holzminden", "Höxter", "Ilm-Kreis", "Ingolstadt", "Jena*", "Jerichower Land", "Kaiserslautern", "Karlsruhe", "Kassel", "Kassel*", "Kaufbeuren", "Kelheim", "Kempten (Allgäu)", "Kiel*", "Kitzingen", "Kleve", "Koblenz*", "Konstanz", "Krefeld*", "Kreis Dithmarschen", "Kreis Heinsberg", "Kreis Herzogtum Lauenburg", "Kreis Nordfriesland", "Kreis Ostholstein", "Kreis Pinneberg", "Kreis Plön", "Kreis Rendsburg-Eckernförde", "Kreis Schleswig-Flensburg", "Kreis Segeberg", "Kreis Steinburg", "Kreis Stormarn", "Kronach", "Kulmbach", "Kusel", "Kyffhäuserkreis", "Köln*", "Lahn-Dill-Kreis", "Landau in der Pfalz*", "Landsberg am Lech", "Landshut", "Landshut*", "Leer", "Leipzig", "Leipzig*", "Leverkusen*", "Lichtenfels", "Limburg-Weilburg", "Lindau", "Lippe", "Ludwigsburg", "Ludwigshafen am Rhein*", "Ludwigslust-Parchim", "Lörrach", "Lübeck*", "Lüchow-Dannenberg", "Lüneburg", "Magdeburg*", "Main-Kinzig-Kreis", "Main-Spessart", "Main-Tauber-Kreis", "Main-Taunus-Kreis", "Mainz*", "Mainz-Bingen", "Mannheim", "Mansfeld-Südharz", "Marburg-Biedenkopf", "Mayen-Koblenz", "Mecklenburgische Seenplatte", "Meißen", "Memmingen", "Merzig-Wadern", "Mettmann", "Miesbach", "Miltenberg", "Minden-Lübbecke", "Mittelsachsen", "Märkisch-Oderland", "Märkischer Kreis", "Mönchengladbach*", "Mühldorf am Inn", "Mülheim an der Ruhr*", "München", "München*", "Münster*", "Neckar-Odenwald-Kreis", "Neu-Ulm", "Neuburg-Schrobenhausen", "Neumarkt in der Oberpfalz", "Neumünster*", "Neunkirchen", "Neustadt an der Aisch-Bad Windsheim", "Neustadt an der Waldnaab", "Neustadt an der Weinstraße*", "Neuwied", "Nienburg/Weser", "Nordhausen", "Nordsachsen", "Nordwestmecklenburg", "Northeim", "Nürnberg", "Nürnberger Land", "Oberallgäu", "Oberbergischer Kreis", "Oberhausen*", "Oberhavel", "Oberspreewald-Lausitz", "Odenwaldkreis", "Oder-Spree", "Offenbach", "Offenbach am Main*", "Oldenburg", "Oldenburg (Oldenburg)*", "Olpe", "Ortenaukreis", "Osnabrück", "Osnabrück*", "Ostalbkreis", "Ostallgäu", "Osterholz", "Ostprignitz-Ruppin", "Paderborn", "Passau", "Peine", "Pfaffenhofen an der Ilm", "Pforzheim", "Pirmasens*", "Potsdam*", "Potsdam-Mittelmark", "Prignitz", "Rastatt", "Ravensburg", "Recklinghausen", "Regen", "Regensburg", "Region Hannover", "Regionalverband Saarbrücken", "Rems-Murr-Kreis", "Remscheid*", "Reutlingen", "Rhein-Erft-Kreis", "Rhein-Hunsrück-Kreis", "Rhein-Kreis Neuss", "Rhein-Lahn-Kreis", "Rhein-Neckar-Kreis", "Rhein-Pfalz-Kreis", "Rhein-Sieg-Kreis", "Rheingau-Taunus-Kreis", "Rheinisch-Bergischer Kreis", "Rhön-Grabfeld", "Rosenheim", "Rostock", "Rostock*", "Rotenburg (Wümme)", "Roth", "Rottal-Inn", "Rottweil", "Saale-Holzland-Kreis", "Saale-Orla-Kreis", "Saalekreis", "Saalfeld-Rudolstadt", "Saarlouis", "Saarpfalz-Kreis", "Salzgitter*", "Salzlandkreis", "Schaumburg", "Schmalkalden-Meiningen", "Schwabach*", "Schwalm-Eder-Kreis", "Schwandorf", "Schwarzwald-Baar-Kreis", "Schweinfurt", "Schwerin", "Schwäbisch Hall", "Siegen-Wittgenstein", "Sigmaringen", "Soest", "Solingen*", "Sonneberg", "Speyer*", "Spree-Neiße", "St. Wendel", "Stade", "Starnberg", "Steinfurt", "Stendal", "Straubing", "Straubing-Bogen", "Stuttgart", "Städteregion Aachen", "Suhl*", "Sächsische Schweiz", "Sömmerda", "Südliche Weinstraße", "Südwestpfalz", "Teltow-Fläming", "Tirschenreuth", "Traunstein", "Trier*", "Trier-Saarburg", "Tuttlingen", "Tübingen", "Uckermark", "Uelzen", "Ulm", "Unna", "Unstrut-Hainich-Kreis", "Unterallgäu", "Vechta", "Verden", "Viersen", "Vogelsbergkreis", "Vogtlandkreis", "Vorpommern-Greifswald", "Vorpommern-Rügen", "Vulkaneifel", "Waldeck-Frankenberg", "Waldshut", "Warendorf", "Wartburgkreis", "Weiden i.d.OPf.", "Weilheim-Schongau", "Weimar*", "Weimarer Land", "Weißenburg-Gunzenhausen", "Werra-Meißner-Kreis", "Wesel", "Wesermarsch", "Westerwaldkreis", "Wetteraukreis", "Wiesbaden*", "Wilhelmshaven*", "Wittenberg", "Wittmund", "Wolfenbüttel", "Wolfsburg*", "Worms*", "Wunsiedel i.Fichtelgebirge", "Wuppertal*", "Würzburg", "Zollernalbkreis", "Zweibrücken*", "Zwickau"], text: `Berlin|BE|27|52524|13410|34263|
Hamburg|HH|121|53551|9993|17391|
München|BY|224|48137|11576|12603|
Köln|NW|177|50933|6950|9633|
Frankfurt am Main|HE|94|50116|8684|6500|
Essen|NW|87|51457|7012|5930|
Stuttgart|BW|329|48782|9177|5897|
Dortmund|NW|67|51515|7466|5884|
Düsseldorf|NW|71|51222|6776|5730|
Bremen|HB|40|53076|8807|5465|
Hannover|NI|276|52370|9733|5151|
Leipzig|SN|185|51340|12371|5049|
Duisburg|NW|69|51432|6765|5043|
Nürnberg|BY|241|49454|11078|4992|
Dresden|SN|68|51051|13738|4868|
Wandsbek|HH|121|53583|10083|4114|t
Bochum|NW|32|51482|7216|3857|
Bochum-Hordel|NW|32|51502|7176|3800|t
Wuppertal|NW|379|51256|7148|3607|
Bielefeld|NW|30|52033|8533|3319|
Bonn|NW|34|50734|7096|3131|
Mannheim|BW|205|49489|8467|3079|
Marienthal|HH|121|53567|10083|2871|t
Karlsruhe|BW|149|49009|8404|2837|
Hamburg-Nord|HH|121|53589|9984|2800|t
Wiesbaden|HE|371|50083|8249|2724|
Münster|NW|225|51962|7626|2701|
Gelsenkirchen|NW|104|51505|7096|2700|
Aachen|NW|330|50777|6083|2652|
Mönchengladbach|NW|220|51185|6442|2617|
Augsburg|BY|14|48372|10898|2591|
Eimsbüttel|HH|121|53574|9957|2519|t
Altona|HH|121|53550|9933|2501|t
Chemnitz|SN|48|50836|12929|2472|
Braunschweig|NI|38|52266|10527|2447|
Krefeld|NW|160|51336|6554|2379|
Halle (Saale)|ST|120|51482|11980|2341|n
Hamburg-Mitte|HH|121|53550|10017|2331|t
Kiel|SH|155|54321|10135|2327|
Magdeburg|ST|198|52128|11629|2298|
Neue Neustadt|ST|198|52150|11633|2268|t
Oberhausen|NW|245|51478|6862|2191|
Freiburg im Breisgau|BW|95|47996|7852|2159|
Lübeck|SH|195|53869|10687|2122|
Erfurt|TH|83|50979|11033|2032|
Harburg|HH|121|53461|9984|2025|t
Hagen|NW|119|51361|7472|1989|
Rostock|MV|293|54089|12140|1982|
Kassel|HE|151|51317|9500|1945|
Hamm|NW|123|51680|7821|1853|
Mainz|RP|203|49984|8279|1849|
Saarbrücken|SL|277|49233|7010|1812|
Herne|NW|134|51539|7226|1721|
Mülheim an der Ruhr|NW|222|51432|6880|1710|
Neukölln|BE|27|52477|13431|1672|t
Osnabrück|NI|257|52273|8050|1664|
Solingen|NW|318|51173|7084|1643|
Ludwigshafen am Rhein|RP|192|49481|8446|1631|
Leverkusen|NW|186|51030|6984|1627|
Oldenburg|NI|253|53141|8215|1592|
Neuss|NW|283|51198|6685|1524|
Prenzlauer Berg|BE|27|52539|13424|1488|t
Kreuzberg|BE|27|52500|13403|1475|t
Potsdam|BB|268|52399|13066|1452|
Heidelberg|BW|129|49408|8691|1433|
Paderborn|NW|262|51719|8754|1421|
Darmstadt|HE|57|49872|8650|1403|
Würzburg|BY|380|49794|9951|1337|
Regensburg|BY|275|49015|12102|1291|
Wolfsburg|NI|376|52424|10782|1230|
Recklinghausen|NW|273|51614|7197|1224|
Göttingen|NI|116|51534|9932|1221|
Heilbronn|BW|131|49140|9220|1207|
Ingolstadt|BY|145|48765|11424|1206|
Ulm|BW|345|48398|9992|1204|
Bottrop|NW|36|51524|6928|1199|
Charlottenburg|BE|27|52517|13283|1198|t
Bergedorf|HH|121|53485|10229|1196|t
Pforzheim|BW|266|48884|8699|1193|
Offenbach|HE|251|50101|8766|1191|
Friedrichshain|BE|27|52516|13455|1178|t
Bremerhaven|HB|41|53536|8593|1174|
Remscheid|NW|279|51180|7192|1171|
Schöneberg|BE|27|52467|13350|1159|t
Nippes|NW|177|50965|6953|1134|t
Reutlingen|BW|280|48491|9204|1126|
Fürth|BY|102|49476|10989|1120|
Moers|NW|367|51453|6633|1078|
Koblenz|RP|158|50354|7579|1073|
Siegen|NW|315|50875|8024|1072|
Bergisch Gladbach|NW|289|50986|7133|1061|
Jena|TH|146|50929|11590|1047|
Gera|TH|105|50880|12082|1046|
Marzahn|BE|27|52545|13570|1037|t
Hildesheim|NI|137|52151|9951|1030|
Erlangen|BY|84|49591|11008|1026|
Witten|NW|80|51444|7353|1012|
Salzgitter|NI|304|52157|10415|1010|
Trier|RP|339|49756|6639|1001|
Zwickau|SN|383|50727|12488|987|
Kaiserslautern|RP|148|49443|7772|987|
Iserlohn|NW|219|51376|7703|979|
Schwerin|MV|313|53629|11413|966|
Gütersloh|NW|118|51907|8378|961|
Wilmersdorf|BE|27|52483|13317|941|t
Düren|NW|70|50804|6493|934|
Esslingen am Neckar|BW|88|48740|9305|923|
Ratingen|NW|213|51297|6849|916|
Marl|NW|273|51657|7090|913|
Lünen|NW|346|51616|7529|910|
Hanau am Main|HE|199|50134|8914|886|n
Velbert|NW|213|51335|7044|876|
Ludwigsburg|BW|191|48897|9192|876|
Flensburg|SH|90|54784|9440|858|
Gesundbrunnen|BE|27|52550|13391|847|t
Cottbus|BB|53|51758|14329|847|
Wilhelmshaven|NI|372|53530|8113|843|
Tübingen|BW|342|48523|9052|834|
Minden|NW|216|52290|8915|828|
Villingen-Schwenningen|BW|311|48062|8494|817|
Konstanz|BW|159|47660|9176|812|
Mitte|BE|27|52520|13405|812|t
Worms|RP|377|49633|8359|810|
Lichterfelde|BE|27|52433|13308|801|t
Dorsten|NW|273|51662|6965|799|
Lüdenscheid|NW|219|51220|7627|793|
Marburg an der Lahn|HE|207|50809|8771|788|n
Neumünster|SH|230|54075|9982|783|
Wedding|BE|27|52547|13356|782|t
Castrop-Rauxel|NW|273|51557|7312|779|
Bogenhausen|BY|224|48152|11616|775|t
Dessau|ST|61|51839|12246|773|
Gladbeck|NW|273|51571|6986|769|
Arnsberg|NW|138|51383|8083|766|
Rheine|NW|325|52285|7440|764|
Viersen|NW|351|51254|6394|761|
Delmenhorst|NI|60|53051|8631|758|
Reinickendorf|BE|27|52567|13333|754|
Bayreuth|BY|24|49948|11579|750|
Hellersdorf|BE|27|52533|13609|748|t
Troisdorf|NW|287|50809|7150|747|
Gießen|HE|107|50587|8676|744|
Bocholt|NW|35|51839|6615|739|
Detmold|NW|190|51938|8873|736|
Steglitz|BE|27|52456|13332|724|t
Norderstedt|SH|170|53686|9980|714|
Lüneburg|NI|197|53251|10414|712|
Celle|NI|46|52623|10080|710|
Moabit|BE|27|52526|13339|709|t
Dinslaken|NW|367|51562|6743|705|
Bamberg|BY|21|49899|10901|700|
Aschaffenburg|BY|13|49977|9152|685|
Neubrandenburg|MV|209|53564|13275|680|
Lippstadt|NW|317|51674|8345|672|
Aalen|BW|258|48838|10093|670|
Neuwied|RP|235|50434|7471|668|
Unna|NW|346|51538|7690|667|
Plauen|SN|353|50497|12138|664|
Herten|NW|273|51596|7144|653|
Herford|NW|133|52115|8673|648|
Grevenbroich|NW|283|51091|6583|647|
Weimar|TH|363|50980|11329|647|
Kerpen|NW|281|50870|6697|642|
Fulda|HE|100|50552|9675|637|
Dormagen|NW|283|51097|6832|635|
Bergheim|NW|281|50956|6640|635|
Garbsen|NI|276|52414|9590|633|
Wesel|NW|367|51667|6620|616|
Kempten (Allgäu)|BY|154|47727|10314|613|n
Schwäbisch Gmünd|BW|258|48800|9798|613|
Sindelfingen|BW|43|48700|9017|613|
Landshut|BY|182|48530|12162|604|
Rosenheim|BY|291|47856|12122|601|
Köpenick|BE|27|52446|13575|601|t
Brandenburg an der Havel|BB|37|52417|12550|598|
Rüsselsheim|HE|113|49990|8422|597|
Berlin Köpenick|BE|27|52442|13582|595|t
Langenfeld|NW|213|51108|6948|593|
Offenburg|BW|255|48474|7945|592|
Stralsund|MV|355|54309|13082|589|
Stolberg (Rheinland)|NW|330|50774|6226|588|
Hameln|NI|122|52104|9356|586|
Zehlendorf|BE|27|52433|13250|584|t
Menden|NW|219|51443|7778|584|
Friedrichshafen|BW|33|47657|9476|584|
Göppingen|BW|114|48704|9652|580|
Görlitz|SN|115|51155|14988|577|
Pankow|BE|27|52569|13402|571|t
Hattingen|NW|80|51399|7186|568|
Tempelhof|BE|27|52467|13400|566|t
Hilden|NW|213|51168|6931|565|
Sankt Augustin|NW|287|50775|7197|560|
Eschweiler|NW|330|50818|6272|557|
Ahlen|NW|359|51763|7889|552|
Bad Salzuflen|NW|190|52086|8744|548|
Euskirchen|NW|89|50661|6787|548|
Meerbusch|NW|283|51253|6688|548|
Wolfenbüttel|NI|375|52164|10541|547|
Hürth|NW|281|50871|6868|546|
Baden-Baden|BW|20|48761|8240|542|
Schweinfurt|BY|312|50049|10222|540|
Neustadt an der Weinstraße|RP|234|49350|8139|539|
Pulheim|NW|281|51000|6806|537|
Neu-Hohenschönhausen|BE|27|52567|13512|533|t
Gummersbach|NW|244|51026|7565|531|
Waiblingen|BW|278|48832|9316|529|
Nordhorn|NI|111|52431|7068|528|
Greifswald|MV|354|54093|13388|527|
Cuxhaven|NI|54|53868|8699|526|
Wetzlar|HE|178|50561|8505|526|
Bergkamen|NW|346|51616|7644|523|
Bad Homburg vor der Höhe|HE|139|50227|8618|518|
Willich|NW|351|51264|6547|518|
Frankfurt (Oder)|BB|93|52347|14551|516|
Emden|NI|77|53367|7208|515|
Neu-Ulm|BY|227|48393|10011|513|
Lingen|NI|79|52521|7318|513|
Winterhude|HH|121|53600|10000|512|t
Erftstadt|NW|281|50815|6794|512|
Neubrück|NW|283|51134|6639|511|n
Ibbenbüren|NW|325|52280|7715|505|
Passau|BY|263|48566|13431|505|
Langenhagen|NI|276|52448|9737|504|
Schwerte|NW|346|51444|7568|503|
Speyer|RP|320|49321|8431|503|
Heidenheim an der Brenz|BW|130|48678|10152|500|
Berlin Treptow|BE|27|52494|13445|500|t
Peine|NI|264|52319|10235|499|
Mariendorf|BE|27|52438|13381|499|t
Neunkirchen/Saar|SL|231|49344|7180|498|
Bad Oeynhausen|NW|216|52207|8804|495|
Lichtenrade|BE|27|52398|13406|494|t
Hof|BY|140|50313|11913|492|
Friedrichsfelde|BE|27|52506|13508|491|t
Kleve|NW|157|51788|6139|490|
Ravensburg|BW|272|47782|9611|488|
Frechen|NW|281|50915|6812|487|
Elmshorn|SH|166|53754|9653|487|
Bornheim|NW|287|50763|6991|485|
Soest|NW|317|51576|8106|480|
Rastatt|BW|271|48858|8210|479|
Erkrath|NW|213|51222|6908|478|
Weißensee|BE|27|52556|13466|476|t
Stuttgart-Ost|BW|329|48784|9210|475|t
Dülmen|NW|52|51832|7281|474|
Frankenthal (Pfalz)|RP|92|49534|8354|474|
Herzogenrath|NW|330|50869|6093|473|
Lörrach|BW|194|47615|7665|470|
Albstadt|BW|381|48216|9026|466|
Gotha|TH|110|50948|10702|466|
Melle|NI|256|52202|8338|465|
Alsdorf|NW|330|50877|6164|463|
Böblingen|BW|43|48682|9012|462|
Gronau (Westfalen)|NW|35|52211|7022|461|
Rheda-Wiedenbrück|NW|118|51850|8300|461|
Neustadt am Rübenberge|NI|276|52505|9459|459|
Kamen|NW|346|51592|7664|459|
Leonberg|BW|43|48800|9017|457|
Singen|BW|159|47759|8840|456|
Stade|NI|323|53593|9476|456|
Langenhorn|HH|121|53667|10017|455|t
Hennef|NW|287|50776|7283|454|
Bünde|NW|133|52198|8586|454|
Meiderich|NW|69|51467|6767|452|t
Wismar|MV|239|53893|11453|452|
Amberg|BY|8|49443|11863|447|
Erkelenz|NW|162|51080|6315|446|
Homburg|SL|303|49326|7339|446|
Straubing|BY|327|48881|12574|445|
Halle Neustadt|ST|300|51479|11916|445|n
Brühl|NW|281|50829|6905|441|
Fellbach|BW|278|48809|9277|439|
Lehrte|NI|276|52372|9979|439|
Nordhausen|TH|237|51502|10796|439|
Lahr/Schwarzwald|BW|255|48340|7869|438|
Eisenach|TH|360|50981|10315|438|
Hoyerswerda|SN|23|51438|14236|436|
Freiberg|SN|217|50911|13339|436|
Pirmasens|RP|267|49202|7605|435|
Goslar|NI|109|51904|10428|435|
Filderstadt|BW|88|48657|9220|435|
Suhl|TH|331|50609|10694|435|
Weinheim|BW|285|49549|8667|433|
Rodgau|HE|250|50026|8886|433|
Bad Kreuznach|RP|18|49841|7867|432|
Monheim am Rhein|NW|213|51092|6892|430|
Gifhorn|NI|108|52478|10551|430|
Bruchsal|BW|149|49124|8598|427|
Rottenburg am Neckar|BW|342|48476|8935|427|
Alt-Hohenschönhausen|BE|27|52546|13501|426|t
Freising|BY|96|48404|11749|425|
Staaken|BE|27|52537|13151|425|t
Weiden|BY|361|49677|12156|425|
Kaufbeuren|BY|152|47882|10622|425|
Oberursel|HE|139|50207|8578|424|
Nettetal|NW|351|51317|6283|424|
Kaarst|NW|283|51229|6619|421|
Wunstorf|NI|276|52424|9436|420|
Eberswalde|BB|22|52835|13820|419|
Bautzen|SN|23|51180|14435|419|
Lemgo|NW|190|52028|8899|419|
Coburg|BY|50|50259|10964|419|
Bietigheim-Bissingen|BW|191|48944|9118|417|
Mülheim|NW|177|50966|7004|417|t
Landau in der Pfalz|RP|179|49198|8117|416|
Heinsberg|NW|162|51064|6100|415|
Seevetal|NI|124|53400|9967|412|
Lankwitz|BE|27|52436|13346|412|t
Königswinter|NW|287|50684|7187|411|
Memmingen|BY|211|47984|10185|411|
Völklingen|SL|277|49252|6859|411|
Borken|NW|35|51844|6858|408|
Rudow|BE|27|52424|13485|408|t
Oranienburg|BB|246|52756|13242|407|
Pinneberg|SH|166|53667|9789|405|
Dreieich|HE|250|50020|8696|403|
Pirna|SN|332|50958|13937|403|
Aurich|NI|15|53469|7482|403|
Barmbek-Nord|HH|121|53605|10040|402|t
Nürtingen|BW|88|48626|9342|402|
Kirchheim unter Teck|BW|88|48647|9454|402|
Laatzen|NI|276|52315|9797|400|
Hückelhoven|NW|162|51056|6227|398|
Dachau|BY|55|48260|11434|397|
Halberstadt|ST|125|51896|11056|397|
Schorndorf|BW|278|48805|9527|396|
Neumarkt in der Oberpfalz|BY|229|49280|11463|395|
Mettmann|NW|213|51250|6975|395|
Löhne|NW|133|52188|8692|395|
Kamp-Lintfort|NW|367|51505|6546|394|
Britz|BE|27|52443|13434|394|t
Bensheim|HE|26|49684|8618|394|
Siegburg|NW|287|50800|7208|391|
Gallus|HE|94|50100|8630|391|t
Freital|SN|332|51002|13649|390|
Ettlingen|BW|149|48941|8408|389|
Voerde|NW|367|51597|6686|387|
Warendorf|NW|359|51951|7988|387|
Sankt Ingbert|SL|303|49277|7117|386|
Altenburg|TH|3|50988|12437|385|
Schwabach|BY|308|49330|11024|385|
Westend|BE|27|52517|13276|385|t
Buckow|BE|27|52432|13460|384|t
Saarlouis|SL|302|49314|6752|383|
Maintal|HE|199|50150|8833|383|
Buxtehude|NI|323|53467|9686|381|
Ahaus|NW|35|52079|7013|381|
Mühlhausen|TH|347|51209|10453|381|
Schwedt/Oder|BB|343|53060|14282|380|
Neustadt/Süd|NW|177|50925|6948|379|t
Beckum|NW|359|51756|8041|378|
Haltern am See|NW|273|51743|7182|377|
Hofheim am Taunus|HE|202|50090|8449|377|
Stendal|ST|326|52607|11859|377|
Wilhelmstadt|BE|27|52525|13177|376|t
Hemer|NW|219|51387|7770|375|
Falkensee|BB|126|52560|13093|374|
Buchholz in der Nordheide|NI|124|53326|9868|374|
Riesa|SN|210|51308|13292|371|
Würselen|NW|330|50818|6135|370|
Germering|BY|101|48134|11376|368|
Wermelskirchen|NW|289|51140|7216|368|
Leinfelden-Echterdingen|BW|88|48694|9168|366|
Coesfeld|NW|52|51944|7168|366|
Schwäbisch Hall|BW|314|49111|9739|365|
Niederkassel|NW|287|50815|7038|364|
Porta Westfalica|NW|216|52230|8916|363|
Datteln|NW|273|51656|7345|363|
Kempen|NW|351|51364|6419|363|
Lage|NW|190|51992|8793|360|
Lurup|HH|121|53593|9877|360|t
Gropiusstadt|BE|27|52425|13467|360|t
Backnang|BW|278|48947|9437|357|
Falkenhagener Feld|BE|27|52552|13168|357|t
Pasing|BY|223|48142|11456|357|t
Wesseling|NW|281|50827|6975|356|
Emsdetten|NW|325|52173|7528|355|
Langen|HE|250|49990|8668|354|
Neu-Isenburg|HE|250|50048|8694|352|
Märkisches Viertel|BE|27|52598|13358|352|t
Zweibrücken|RP|382|49247|7370|352|
Sinsheim|BW|285|49253|8879|352|
Greven|NW|325|52094|7594|350|
Uelzen|NI|344|52966|10561|349|
Bernau bei Berlin|BB|22|52680|13587|348|n
Tuttlingen|BW|341|47985|8818|348|
Merseburg|ST|300|51355|11989|347|
Steinfurt|NW|325|52150|7337|346|
Spandau|BE|27|52551|13199|345|t
Wernigerode|ST|125|51836|10782|344|
Balingen|BW|381|48275|8855|344|
Schönebeck (Elbe)|ST|305|52017|11731|343|
Tegel|BE|27|52576|13294|342|t
Meppen|NI|79|52691|7291|341|
Papenburg|NI|79|53077|7404|341|
Geldern|NW|157|51519|6324|340|
Kehl|BW|255|48573|7815|340|
Vegesack|HB|40|53167|8617|340|t
Jülich|NW|70|50922|6363|339|
Leer (Ostfriesland)|NI|183|53232|7461|338|
Limburg an der Lahn|HE|188|50384|8050|338|
Goch|NW|157|51679|6159|337|
Ostfildern|BW|88|48727|9250|335|
Fürstenwalde|BB|249|52361|14062|335|n
Fürstenfeldbruck|BY|101|48179|11255|335|
Erding|BY|82|48306|11907|335|
Korschenbroich|NW|283|51191|6514|334|
Farmsen-Berne|HH|121|53606|10120|333|t
Dietzenbach|HE|250|50010|8778|332|
Itzehoe|SH|171|53921|9515|330|
Burglesum|HB|40|53165|8689|330|t
Seelze|NI|276|52396|9597|328|
Lichtenberg|BE|27|52514|13500|328|t
Ottensen|HH|121|53550|9917|327|t
Mörfelden-Walldorf|HE|113|49995|8584|327|
Höxter|NW|143|51775|9382|327|
Gevelsberg|NW|80|51320|7339|326|
Winsen (Luhe)|NI|124|53358|10213|326|
Radebeul|SN|210|51106|13660|326|
Nienburg|NI|236|52646|9221|326|n
Viernheim|HE|26|49540|8578|326|
Ennepetal|NW|80|51298|7363|326|
Georgsmarienhütte|NI|256|52203|8045|325|
Rheinfelden|BW|194|47560|7787|325|
Königs Wusterhausen|BB|56|52301|13633|325|
Stuhr|NI|62|53033|8750|325|
Biberach an der Riß|BW|29|48093|9790|323|
Crailsheim|BW|314|49134|10072|322|
Meschede|NW|138|51350|8283|322|
Rheinberg|NW|367|51546|6595|321|
Werl|NW|317|51555|7914|321|
Bernburg|ST|305|51795|11740|321|
Eisenhüttenstadt|BB|249|52150|14650|320|
Wedel|SH|166|53584|9698|319|
Neuruppin|BB|261|52928|12803|319|
Ansbach|BY|12|49305|10593|318|
Kreuztal|NW|315|50968|7988|317|
Lampertheim|HE|26|49598|8472|316|
Idar-Oberstein|RP|31|49714|7308|316|
Fennpfuhl|BE|27|52529|13473|315|t
Osterholz-Scharmbeck|NI|260|53227|8795|314|
Bramsche|NI|256|52409|7973|313|
Lohmar|NW|287|50839|7214|313|
Herrenberg|BW|43|48595|8866|313|
Güstrow|MV|292|53797|12173|312|
Cloppenburg|NI|49|52848|8045|311|
Ganderkesee|NI|252|53033|8533|311|
Merzig|SL|212|49443|6639|311|
Deggendorf|BY|59|48841|12961|310|
Kornwestheim|BW|191|48862|9186|310|
Northeim|NI|240|51707|10000|308|
Werne|NW|346|51664|7634|308|
Bad Vilbel|HE|370|50179|8738|307|
Bad Hersfeld|HE|135|50872|9709|307|
Forchheim|BY|91|49718|11059|304|
Oer-Erkenschwick|NW|273|51642|7264|304|
Marienfelde|BE|27|52419|13367|303|t
Tönisvorst|NW|351|51321|6494|302|
Bad Nauheim|HE|370|50365|8739|302|
Schwelm|NW|80|51286|7294|302|
Waltrop|NW|273|51621|7402|302|
Burgdorf|NI|276|52446|10006|302|
Ahrensburg|SH|172|53675|10226|301|
Eidelstedt|HH|121|53607|9905|301|t
Radolfzell am Bodensee|BW|159|47742|8971|300|
Achim|NI|350|53014|9026|300|
Wittenberg|ST|373|51866|12650|300|n
Delbrück|NW|262|51765|8562|298|
Springe|NI|276|52208|9554|298|
Weißenfels|ST|42|51202|11968|297|
Vechta|NI|349|52726|8286|297|
Naumburg|ST|42|51150|11810|297|
Wegberg|NW|162|51142|6284|296|
Sundern|NW|138|51328|8004|296|
Andernach|RP|208|50431|7404|295|
Weil am Rhein|BW|194|47593|7621|295|
Taunusstein|HE|288|50150|8152|295|
Gaggenau|BW|271|48800|8333|294|
Geesthacht|SH|163|53436|10378|294|
Zeitz|ST|42|51050|12137|294|
Haan|NW|213|51194|7013|294|
Oelde|NW|359|51829|8147|292|
Emmerich|NW|157|51839|6248|292|
Bühl|BW|271|48697|8135|291|
Friedberg|BY|1|48357|10985|291|
Wetter (Ruhr)|NW|80|51388|7393|291|
Wittenau|BE|27|52593|13321|290|t
Senftenberg|BB|247|51525|14002|289|
Düsseldorf-Pempelfort|NW|71|51238|6787|289|t
Vaihingen an der Enz|BW|191|48936|8960|288|
Köthen|ST|11|51752|11971|287|
Rietberg|NW|118|51809|8428|286|
Warstein|NW|317|51445|8348|285|
Meißen|SN|210|51162|13474|284|
Neuburg an der Donau|BY|228|48732|11187|283|
Geilenkirchen|NW|162|50967|6118|283|
Rendsburg|SH|168|54307|9663|283|
Niederschönhausen|BE|27|52585|13403|283|t
Schwandorf in Bayern|BY|310|49325|12110|282|n
Plettenberg|NW|219|51210|7873|282|
Baunatal|HE|150|51252|9408|281|
Neustadt/Nord|NW|177|50949|6948|281|t
Bretten|BW|149|49037|8707|281|
Lennestadt|NW|254|51117|8067|281|
Kevelaer|NW|157|51582|6246|280|
Stuttgart Feuerbach|BW|329|48809|9157|280|
Saalfeld/Saale|TH|301|50648|11365|280|
Geislingen an der Steige|BW|114|48624|9827|279|
Einbeck|NI|240|51820|9870|279|
Rinteln|NI|306|52186|9079|278|
Baesweiler|NW|330|50910|6189|278|
Bad Neuenahr-Ahrweiler|RP|0|50543|7111|278|
Winnenden|BW|278|48876|9398|277|
Nordenham|NI|368|53486|8481|277|
Heiligenhaus|NW|213|51327|6971|277|
St. Pauli|HH|121|53557|9964|276|t
Kulmbach|BY|174|50101|11450|275|
Bad Zwischenahn|NI|10|53183|8000|275|
Selm|NW|346|51697|7468|275|
Mechernich|NW|89|50593|6652|275|
Altstadt Sud|NW|177|50933|6960|275|t
Leichlingen|NW|289|51106|7019|274|
Königsbrunn|BY|14|48275|10892|274|
Friedberg|HE|370|50337|8756|274|
Hamminkeln|NW|367|51733|6590|274|
Neckarsulm|BW|131|49189|9225|274|
Emmendingen|BW|78|48121|7854|273|
Overath|NW|289|50933|7284|272|
Leimen|BW|285|49347|8687|271|
Rathenow|BB|126|52607|12337|271|
Petershagen|NW|216|52375|8965|270|
Limbach-Oberfrohna|SN|383|50859|12762|270|
Ilmenau|TH|144|50683|10919|270|
Wangen im Allgäu|BW|272|47690|9832|270|
Brilon|NW|138|51395|8572|270|
Landsberg am Lech|BY|180|48048|10883|270|
Friedenau|BE|27|52471|13328|269|t
Mahlsdorf|BE|27|52509|13614|269|t
Hakenfelde|BE|27|52559|13208|269|t
Verden (Aller)|NI|350|52923|9235|269|
Sankt Wendel|SL|322|49466|7168|269|
Rösrath|NW|289|50896|7182|268|
Kelkheim (Taunus)|HE|202|50137|8450|268|
Strausberg|BB|218|52579|13887|266|
Mühlheim am Main|HE|250|50117|8833|264|n
Glauchau|SN|383|50820|12545|264|
Altglienicke|BE|27|52411|13536|264|t
Lauf an der Pegnitz|BY|242|49514|11282|264|
Sprockhövel|NW|80|51347|7243|264|
Espelkamp|NW|216|52382|8621|263|
Mühlacker|BW|81|48948|8837|263|
Lübbecke|NW|216|52307|8614|263|
Wiehl|NW|244|50950|7551|262|
Rheinbach|NW|287|50626|6949|262|
Weinstadt-Endersbach|BW|278|48813|9364|261|n
Schmallenberg|NW|138|51155|8285|261|
Hennigsdorf|BB|246|52636|13204|261|
Stuttgart Mühlhausen|BW|329|48842|9230|261|t
Ehingen an der Donau|BW|2|48283|9728|260|
Garmisch-Partenkirchen|BY|103|47492|11096|260|
Horb am Neckar|BW|97|48444|8691|259|
Zittau|SN|115|50898|14808|257|
Zirndorf|BY|102|49442|10954|257|
Olpe|NW|254|51029|7851|256|
Arnstadt|TH|144|50840|10952|256|
Wiesloch|BW|285|49295|8698|256|
Herdecke|NW|80|51400|7436|256|
Unterschleißheim|BY|223|48280|11577|255|
Übach-Palenberg|NW|162|50918|6123|255|
Helmstedt|NI|132|52228|11010|255|
Meckenheim|NW|287|50624|7029|255|
Rottweil|BW|297|48168|8627|255|
Rudolstadt|TH|301|50720|11340|254|
Heppenheim an der Bergstrasse|HE|26|49641|8632|254|n
Bad Honnef|NW|287|50643|7228|253|
Griesheim|HE|58|49861|8572|252|
Ellwangen (Jagst)|BW|258|48962|10132|252|
Reinbek|SH|172|53517|10249|252|
Wolfen|ST|11|51661|12269|252|
Varel|NI|99|53397|8136|252|
Netphen|NW|315|50917|8100|251|
Butzbach|HE|370|50434|8671|251|
Lohne (Oldenburg)|NI|349|52666|8238|251|
Mosbach|BW|226|49354|9151|251|
Norden|NI|15|53596|7206|250|
Pfungstadt|HE|58|49806|8603|250|
Roth|BY|295|49248|11091|250|
Hannoversch Münden|NI|116|51415|9650|250|
Hattersheim|HE|202|50069|8486|250|
Delitzsch|SN|238|51526|12343|249|
Ingelheim am Rhein|RP|204|49971|8059|249|
Biesdorf|BE|27|52509|13553|249|t
Burg bei Magdeburg|ST|147|52272|11855|249|n
Bedburg|NW|281|50993|6571|249|
Aschersleben|ST|305|51757|11461|248|
Wertheim|BW|201|49759|9508|248|
Apolda|TH|364|51026|11516|247|
Attendorn|NW|254|51126|7903|247|
Waldkraiburg|BY|221|48208|12399|246|
Bingen am Rhein|RP|204|49967|7899|246|
Nieder-Ingelheim|RP|204|49978|8072|245|t
Salzkotten|NW|262|51672|8601|245|
Lindau (Bodensee)|BY|189|47546|9684|245|
Korbach|HE|357|51276|8873|244|
Achern|BW|255|48631|8076|244|
Dillenburg|HE|178|50741|8287|244|
Obertshausen|HE|250|50071|8851|244|
Walsrode|NI|128|52862|9593|244|
Friedrichsdorf|HE|139|50250|8643|244|
Werdau|SN|383|50736|12375|244|
Eisleben Lutherstadt|ST|206|51528|11548|243|n
Bad Oldesloe|SH|172|53812|10374|243|
Warburg|NW|143|51490|9146|243|
Syke|NI|62|52913|8822|242|
Weiterstadt|HE|58|49904|8589|242|
Harsewinkel|NW|118|51962|8228|242|
Wallenhorst|NI|256|52350|8017|242|
Ludwigsfelde|BB|336|52303|13254|241|
Ditzingen|BW|191|48827|9067|241|
Greiz|TH|112|50658|12199|241|
Schleswig|SH|169|54522|9559|241|
Radevormwald|NW|244|51202|7360|241|
Lüdinghausen|NW|52|51768|7444|240|
Verl|NW|118|51883|8517|240|
Markkleeberg|SN|184|51276|12369|240|
Olching|BY|101|48200|11333|239|
Sonneberg|TH|319|50359|11175|239|
Freudenstadt|BW|97|48467|8414|238|
Weingarten|BW|272|47810|9639|238|
Calw|BW|45|48714|8740|237|
Wipperfürth|NW|244|51116|7399|237|
Groß-Gerau|HE|113|49921|8482|236|
Neuehrenfeld|NW|177|50958|6936|236|t
Stellingen|HH|121|53592|9929|234|t
Ronnenberg|NI|276|52319|9655|234|
Eckernförde|SH|168|54468|9838|233|
Geretsried|BY|19|47858|11480|233|
Sangerhausen|ST|206|51472|11295|233|
Herzogenaurach|BY|85|49568|10886|233|
Blieskastel|SL|303|49237|7256|232|
Pfaffenhofen an der Ilm|BY|265|48530|11505|231|
Sasel|HH|121|53654|10112|231|t
Annaberg-Buchholz|SN|86|50580|13006|230|
Starnberg|BY|324|48002|11344|230|
Stadthagen|NI|306|52323|9203|230|
Sehnde|NI|276|52314|9968|230|
Opladen|NW|289|51069|7004|230|n
Fröndenberg|NW|346|51476|7770|229|
Staßfurt|ST|305|51852|11585|229|
Bad Harzburg|NI|109|51883|10562|229|
Nagold|BW|45|48550|8724|229|
Duderstadt|NI|116|51513|10260|229|
Forst (Lausitz)|BB|321|51735|14640|228|
Quedlinburg|ST|125|51788|11150|228|
Idstein|HE|288|50218|8267|228|
Kalk|NW|177|50940|7006|228|t
Öhringen|BW|141|49199|9507|227|
Lindlar|NW|244|51020|7378|227|
Lengerich|NW|325|52187|7860|226|
Isernhagen Farster Bauerschaft|NI|276|52471|9842|226|n
Schwetzingen|BW|285|49382|8582|225|
Jüchen|NW|283|51100|6500|225|
Haren|NI|79|52793|7241|225|
Rees|NW|157|51763|6398|225|
Reichenbach/Vogtland|SN|353|50623|12303|225|
Bad Mergentheim|BW|201|49492|9774|224|
Crimmitschau|SN|383|50816|12390|224|
Vreden|NW|35|52038|6828|224|
Waldshut-Tiengen|BW|358|47623|8217|224|
Werder (Havel)|BB|269|52379|12934|223|
Poppenbüttel|HH|121|53659|10085|223|t
Niederrad|HE|94|50083|8628|223|t
Leutkirch im Allgäu|BW|272|47827|10020|223|
Wülfrath|NW|213|51282|7038|223|
Coswig|SN|210|51132|13583|223|
Neustrelitz|MV|209|53361|13073|222|
Karlshorst|BE|27|52484|13532|222|t
Senden|BY|227|48324|10044|222|
Büren|NW|262|51551|8560|222|
Rotenburg (Wümme)|NI|294|53111|9411|221|
Metzingen|BW|280|48537|9283|221|
Weißwasser|SN|115|51504|14640|220|
Meinerzhagen|NW|219|51107|7648|219|
Elsdorf|NW|281|50937|6568|219|
Soltau|NI|128|52986|9843|219|
Marsberg|NW|138|51462|8850|219|
Seesen|NI|109|51891|10178|219|
Westerstede|NI|10|53257|7927|219|
Hohen Neuendorf|BB|246|52676|13278|218|
Gelnhausen|HE|199|50202|9187|218|
Alfter|NW|287|50733|7017|218|
Sondershausen|TH|176|51370|10870|218|
Groß-Umstadt|HE|58|49869|8932|217|
Stadtallendorf|HE|207|50823|9013|217|
Karben|HE|370|50230|8772|216|
Bad Pyrmont|NI|122|51986|9252|216|
Luckenwalde|BB|336|52090|13168|216|
Guben|BB|321|51950|14714|216|
Donaueschingen|BW|311|47955|8497|216|
Xanten|NW|367|51659|6453|215|
Lebach|SL|302|49411|6910|215|
Meiningen|TH|307|50568|10415|215|
Büdingen|HE|370|50290|9111|215|
Dillingen|SL|302|49356|6728|215|
Überlingen|BW|33|47770|9171|215|
Wilnsdorf|NW|315|50817|8100|215|
Waren (Müritz)|MV|209|53520|12680|214|
Weilheim in Oberbayern|BY|362|47842|11155|214|
Kitzingen|BY|156|49740|10151|213|
Riedstadt|HE|113|49834|8496|213|
Auerbach/Vogtland|SN|353|50512|12401|213|
Bad Soden am Taunus|HE|202|50141|8504|213|
Schortens|NI|99|53533|7950|213|
Wittmund|NI|374|53577|7778|213|
Döbeln|SN|217|51122|13110|213|
Lichtenfels|BY|187|50146|11059|213|
Bad Kissingen|BY|17|50202|10078|213|
Sonthofen|BY|243|47518|10283|212|
Traunreut|BY|338|47963|12592|212|
Eschwege|HE|366|51184|10053|211|
Eppingen|BW|131|49136|8912|211|
Herborn|HE|178|50681|8304|211|
Halle|NW|118|52060|8361|210|
Salzwedel|ST|5|52854|11152|210|
Püttlingen|SL|277|49286|6887|210|
Aichach|BY|1|48458|11134|210|
Vaterstetten|BY|72|48105|11768|210|
Holzminden|NI|142|51828|9446|209|
Versmold|NW|118|52040|8153|209|
Germersheim|RP|106|49223|8364|209|
Prenzlau|BB|343|53316|13863|208|
Bruchköbel|HE|199|50178|8923|208|
Altena|NW|219|51295|7673|208|
Sömmerda|TH|333|51159|11115|208|
Unterhaching|BY|223|48066|11616|208|
Husum|SH|164|54486|9052|208|
Engelskirchen|NW|244|50988|7414|207|
Sulzbach-Rosenberg|BY|9|49501|11746|207|
Haßloch|RP|16|49363|8258|207|
Hiddenhausen|NW|133|52167|8617|207|
Bad Berleburg|NW|315|51052|8392|207|
Ennigerloh|NW|359|51838|8031|207|
Bückeburg|NI|306|52261|9049|207|
Edewecht|NI|10|53127|7984|206|
Hockenheim|BW|285|49323|8552|206|
Geseke|NW|317|51641|8511|206|
Stadtlohn|NW|35|51994|6919|206|
Heide|SH|161|54196|9099|205|
Eislingen/Fils|BW|114|48695|9707|205|
Bad Rappenau|BW|131|49238|9102|205|
Bergneustadt|NW|244|51025|7656|205|
Nottuln|NW|52|51933|7350|204|
Rummelsburg|BE|27|52502|13493|204|t
Quickborn|SH|166|53728|9909|204|
Eschborn|HE|202|50143|8571|203|
Rheinstetten|BW|149|48968|8307|203|
Oberkirch|BW|255|48532|8079|203|
Werdohl|NW|219|51260|7766|203|
Senden|NW|52|51856|7483|203|
Friesoythe|NI|49|53023|7858|203|
Haldensleben I|ST|44|52289|11410|202|n
Schmargendorf|BE|27|52475|13291|202|t
Gersthofen|BY|14|48424|10873|202|
Haiger|HE|178|50742|8208|202|
Vlotho|NW|133|52165|8860|202|
Zülpich|NW|89|50694|6654|202|
Giengen an der Brenz|BW|130|48622|10243|202|
Waghäusel|BW|149|49250|8513|201|
Wittenberge|BB|270|53005|11750|201|
Waldkirch|BW|78|48096|7964|201|
Neu Wulmstorf|NI|124|53467|9800|201|
Hessisch Oldendorf|NI|122|52173|9249|201|
Kürten|NW|289|51050|7267|201|
Nidderau|HE|199|50238|8867|200|
Rastede|NI|10|53250|8200|200|
Wachtberg|NW|287|50633|7100|200|
Flörsheim|HE|202|50013|8428|200|
Schwanewede|NI|260|53233|8600|200|
Mössingen|BW|342|48406|9054|200|
Heusweiler|SL|277|49336|6930|200|
Wenden|NW|254|50967|7867|199|
Hörstel|NW|325|52298|7584|198|
Wandlitz|BB|22|52742|13458|198|
Steinhagen|NW|118|52000|8400|198|
Enger|NW|133|52141|8558|198|
Bad Waldsee|BW|272|47920|9755|198|
Eitorf|NW|287|50767|7450|197|
Kaltenkirchen|SH|170|53833|9958|197|
Günzburg|BY|117|48456|10277|197|
Bad Schwartau|SH|165|53919|10697|197|
Seligenstadt|HE|250|50043|8974|195|
Bad Driburg|NW|143|51733|9020|195|
Waldbröl|NW|244|50876|7617|195|
Teltow|BB|269|52403|13260|195|
Nördlingen|BY|65|48851|10489|194|
Ochtrup|NW|325|52208|7190|194|
Schwalmtal|NW|351|51217|6267|194|
Französisch Buchholz|BE|27|52602|13430|194|t
Mayen|RP|208|50328|7223|194|
Hechingen|BW|381|48352|8963|194|
Bönen|NW|346|51600|7767|193|
Telgte|NW|359|51980|7783|193|
Schopfheim|BW|194|47651|7821|193|
Puchheim|BY|101|48150|11350|193|
Steilshoop|HH|121|53610|10059|193|t
Weil der Stadt|BW|43|48750|8872|193|
Schwalmstadt|HE|309|50933|9217|192|
Frankenberg (Eder)|HE|357|51059|8801|192|
Bremervörde|NI|294|53485|9143|192|
Gauting|BY|324|48069|11377|192|
Burscheid|NW|289|51085|7114|192|
Schifferstadt|RP|286|49384|8378|192|
Ottobrunn|BY|223|48065|11663|192|
Schneverdingen|NI|128|53117|9795|191|
Parchim|MV|193|53426|11849|191|
Rhede|NW|35|51835|6696|191|
Alfeld (Leine)|NI|137|51984|9820|191|
Bexbach|SL|303|49346|7255|191|
Gröbenzell|BY|101|48200|11367|191|
Bad Münstereifel|NW|89|50557|6764|190|
Gerlingen|BW|191|48800|9063|190|
Heusenstamm|HE|250|50056|8801|190|
Laupheim|BW|29|48228|9879|190|
Lauchhammer|BB|247|51488|13766|189|
Alzenau in Unterfranken|BY|13|50089|9065|189|
Finsterwalde|BB|76|51634|13707|189|
Oberschöneweide|BE|27|52461|13521|189|t
Buchen in Odenwald|BW|226|49524|9323|188|n
Langen|NI|54|53606|8595|188|
Karow|BE|27|52609|13481|188|t
Borna|SN|184|51124|12496|188|
Dingolfing|BY|64|48642|12493|188|
Lahnstein|RP|284|50300|7617|187|
Radeberg|SN|23|51111|13912|187|
Torgau|SN|238|51560|12996|187|
Dillingen an der Donau|BY|63|48582|10495|187|
Bad Münder am Deister|NI|122|52196|9464|187|
Sarstedt|NI|137|52235|9854|187|
Schwalbach|SL|302|49300|6817|187|
Bad Dürkheim|RP|16|49462|8172|186|
Kaulsdorf|BE|27|52517|13589|186|t
Vellmar|HE|150|51358|9480|186|
Freudenberg|NW|315|50897|7874|186|
Sachsenheim|BW|191|48960|9065|185|
Schramberg|BW|297|48224|8386|185|
Aue|SN|86|50590|12707|185|
Schwarzenberg/Erzgebirge|SN|86|50538|12785|185|
Marktoberdorf|BY|259|47780|10617|185|
Illingen|SL|231|49374|7048|184|
Schkeuditz|SN|238|51397|12221|184|
Hemmingen|NI|276|52314|9724|184|
Mölln|SH|163|53617|10687|184|
Wadgassen|SL|302|49267|6783|184|
Finnentrop|NW|254|51168|7973|184|
Traunstein|BY|338|47868|12643|184|
Kreuzau|NW|70|50747|6491|184|
Löbau|SN|115|51100|14667|183|
Donauwörth|BY|65|48718|10779|183|
Sulzbach/Saar|SL|277|49299|7057|183|
Lilienthal|NI|260|53142|8903|182|
Kamenz|SN|23|51268|14094|182|
Pfullingen|BW|280|48465|9228|182|
Burghausen|BY|6|48169|12831|182|
Neufahrn bei Freising|BY|96|48316|11663|182|
Johannisthal|BE|27|52446|13507|182|t
Kronach|BY|173|50240|11333|182|
Alzey|RP|7|49747|8115|182|
Nidda|HE|370|50413|9006|182|
Marktredwitz|BY|378|50004|12086|182|
Kierspe|NW|219|51134|7591|181|
Bad Langensalza|TH|347|51108|10646|181|
Tettnang|BW|33|47669|9591|181|
Wildeshausen|NI|252|52894|8434|181|
Müllheim|BW|39|47808|7630|180|
Korntal-Münchingen|BW|191|48832|9121|180|
Eppelborn|SL|231|49400|6967|180|
Bad Wildungen|HE|357|51120|9125|180|
Grimma|SN|184|51234|12720|179|
Charlottenburg-Nord|BE|27|52530|13294|179|t
Kolbermoor|BY|291|47850|12067|179|
Altstadt Nord|NW|177|50939|6958|179|t
Uetersen|SH|166|53688|9664|179|
Karlsfeld|BY|55|48227|11476|179|
Saulgau|BW|316|48017|9501|179|n
Oschersleben|ST|44|52030|11229|179|
Kleinmachnow|BB|269|52408|13225|178|
Wittlich|RP|28|49986|6893|178|
Sinzig|RP|0|50544|7246|178|
Konz|RP|340|49700|6576|178|
Reinheim|HE|58|49829|8836|178|
Holzwickede|NW|346|51500|7633|178|
Brakel|NW|143|51718|9186|178|
Weißenburg in Bayern|BY|365|49031|10972|178|
Taufkirchen|BY|223|48049|11617|177|
Alsfeld|HE|352|50752|9271|177|
Munster|NI|128|52986|10088|177|
Gartenstadt|RP|286|49459|8404|177|t
Kronberg im Taunus|HE|139|50184|8523|177|
Schmalkalden|TH|307|50721|10444|177|
Bad Aibling|BY|291|47864|12011|176|
Halver|NW|219|51186|7498|176|
Templin|BB|343|53119|13502|176|
Mühldorf am Inn|BY|221|48247|12522|176|
Eilenburg|SN|238|51460|12633|176|
Schmelz|SL|302|49433|6850|175|
Heiligensee|BE|27|52614|13245|175|t
Haar|BY|223|48109|11726|175|
Kronberg Tal|HE|139|50179|8504|175|n
Friedrichshagen|BE|27|52450|13625|175|t
Bendorf|RP|208|50423|7579|174|
Lübbenau/Spreewald|BB|247|51862|13952|174|
Renningen|BW|43|48770|8939|174|
Bad Tölz|BY|19|47761|11559|174|
Nümbrecht|NW|244|50904|7541|174|
Oerlinghausen|NW|190|51954|8662|174|
Hummelsbüttel|HH|121|53648|10042|173|t
Moosburg|BY|96|48471|11938|173|
Wittstock|BB|261|53161|12483|173|n
Meerane|SN|383|50847|12465|173|
Cham|BY|47|49226|12655|173|
Oberasbach|BY|102|49423|10958|173|
Wadern|SL|212|49541|6888|172|
Michelstadt|HE|248|49676|9004|172|
Wörth am Rhein|RP|106|49049|8260|172|
Schlüchtern|HE|199|50349|9525|172|
Heilbad Heiligenstadt|TH|73|51378|10137|172|
Wolfratshausen|BY|19|47913|11422|171|
Baumschulenweg|BE|27|52466|13485|171|t
Blomberg|NW|190|51943|9091|171|
Ribnitz-Damgarten|MV|355|54242|12457|171|
Zossen|BB|336|52216|13449|171|
Selb|BY|378|50171|12130|171|
Gescher|NW|35|51954|7005|171|
Hochheim am Main|HE|202|50014|8352|170|
Eutin|SH|165|54140|10608|169|
Bad Reichenhall|BY|25|47730|12878|169|
Gilching|BY|324|48108|11294|168|
Bad Arolsen|HE|357|51380|9014|168|
Frankenberg/Sachsen|SN|217|50913|13040|168|
Eltville am Rhein|HE|288|50029|8118|168|
Stockach|BW|159|47851|9009|168|
Schneeberg|SN|86|50595|12641|167|
Diepholz|NI|62|52608|8370|167|
Heidenau|SN|332|50972|13867|167|
Neustadt bei Coburg|BY|50|50330|11121|167|
Vilshofen|BY|263|48627|13192|166|
Bobingen|BY|14|48271|10834|166|
Losheim am See|SL|212|49510|6746|166|
Wassenberg|NW|162|51100|6155|166|
Mittweida|SN|217|50986|12975|166|
Nauen|BB|126|52607|12874|166|
Sigmaringen|BW|316|48088|9230|165|
Babenhausen|HE|58|49965|8951|165|
Großenhain|SN|210|51290|13534|165|
Frohnau|BE|27|52633|13290|165|t
Hille|NW|216|52333|8750|165|
Stockelsdorf|SH|165|53892|10647|165|
Bad Säckingen|BW|358|47554|7946|165|
Hohenstein-Ernstthal|SN|383|50801|12713|165|
Illertissen|BY|227|48223|10104|165|
Gunzenhausen|BY|365|49117|10760|164|
Hilchenbach|NW|315|50997|8111|164|
Hofgeismar|HE|150|51496|9385|164|
Königslutter am Elm|NI|132|52251|10817|164|
Bad Salzungen|TH|360|50813|10236|164|
Seeheim-Jugenheim|HE|58|49765|8652|163|
Loxstedt|NI|54|53467|8650|163|
Kirchhain|HE|207|50827|8928|163|
Hückeswagen|NW|244|51150|7345|163|
Großostheim|BY|13|49920|9076|163|
Kirchlengern|NW|133|52200|8633|163|
Hünfeld|HE|100|50680|9767|163|
Weilerswist|NW|89|50753|6846|163|
Hochfeld|NW|69|51419|6755|162|t
Remagen|RP|0|50579|7227|162|
Baiersbronn|BW|97|48503|8377|162|
Wendelstein|BY|295|49352|11151|162|
Leopoldshöhe|NW|190|52012|8698|162|
Vechelde|NI|264|52260|10365|162|
Boppard|RP|282|50231|7590|162|
Halstenbek|SH|166|53633|9850|162|
Glinde|SH|172|53544|10200|162|
Nikolassee|BE|27|52434|13201|161|t
Bassum|NI|62|52851|8728|161|
Neustadt in Holstein|SH|165|54107|10814|161|
Neuenhagen bei Berlin|BB|218|52530|13689|161|
Brake (Unterweser)|NI|368|53333|8483|161|n
Schrobenhausen|BY|228|48561|11261|161|
Rahden|NW|216|52434|8613|161|
Lohr am Main|BY|200|49989|9572|161|
Künzell|HE|100|50544|9718|161|
Hermsdorf|BE|27|52614|13306|161|t
Brüggen|NW|351|51240|6184|161|
Erwitte|NW|317|51613|8338|160|
Penzberg|BY|362|47753|11377|160|
Bad Neustadt an der Saale|BY|290|50322|10207|160|
Witzenhausen|HE|366|51341|9855|160|
Bad Segeberg|SH|170|53943|10302|160|
Ginsheim-Gustavsburg|HE|113|49971|8345|160|
Damme|NI|349|52522|8198|160|
Wardenburg|NI|252|53067|8200|160|
Grefrath|NW|351|51336|6341|160|
Oschatz|SN|238|51300|13110|160|
Beckingen|SL|212|49400|6700|159|
Blankenburg|ST|125|51790|10955|159|
Hövelhof|NW|262|51817|8650|159|
Uslar|NI|240|51657|9635|159|
Hettstedt|ST|206|51650|11512|159|
Ratekau|SH|165|53950|10733|159|
Ebersbach an der Fils|BW|114|48716|9524|159|
Freilassing|BY|25|47841|12981|159|
Unterkrozingen|BW|39|47919|7690|159|t
Bruckmühl|BY|291|47879|11911|158|
Olsberg|NW|138|51356|8489|158|
Schiffweiler|SL|231|49367|7133|157|
Preetz|SH|167|54235|10278|157|
Dahlem|BE|27|52458|13287|157|t
Bad Essen|NI|256|52317|8333|157|
Wendlingen am Neckar|BW|88|48671|9376|157|
Kelheim|BY|153|48917|11886|157|
Weener|NI|183|53163|7350|157|
Zerbst|ST|11|51966|12085|156|
Königstein im Taunus|HE|139|50179|8471|156|
Riegelsberg|SL|277|49300|6933|156|
Simmerath|NW|330|50600|6300|156|
Klingenstein|BW|2|48418|9908|156|n
Spenge|NW|133|52140|8485|156|
Eberbach|BW|285|49467|8990|156|
Odenthal|NW|289|51033|7117|156|
Bitterfeld-Wolfen|ST|11|51624|12324|156|
Marbach am Neckar|BW|191|48940|9260|156|
Hude (Oldenburg)|NI|252|53108|8463|155|
Bad Bentheim|NI|111|52301|7158|155|
Ottweiler|SL|231|49401|7164|155|
Niederkrüchten|NW|351|51200|6217|154|
Angermünde|BB|343|53015|13999|154|
Bilderstoeckchen|NW|177|50970|6930|154|t
Ober-Ramstadt|HE|58|49831|8749|153|
Bürstadt|HE|26|49643|8459|153|
Clausthal-Zellerfeld|NI|109|51810|10338|153|
Straelen|NW|157|51442|6266|153|
Altdorf|BY|242|49386|11357|153|
Garching bei München|BY|223|48249|11651|153|
Adlershof|BE|27|52436|13548|152|t
Oyten|NI|350|53050|9017|152|
Lauda-Königshofen|BW|201|49565|9708|152|
Neu-Anspach|HE|139|50317|8500|152|
Karlstadt|BY|200|49960|9772|152|
Beverungen|NW|143|51668|9374|152|
Drensteinfurt|NW|359|51795|7738|152|
Deutz|NW|177|50935|6975|152|t
Freiberg am Neckar|BW|191|48932|9202|152|
Wurzen|SN|184|51371|12739|152|
Much|NW|287|50904|7403|152|
Holzkirchen|BY|214|47877|11702|151|
Eggenstein-Leopoldshafen|BW|149|49090|8399|151|
Ascheberg|NW|52|51783|7617|151|
Bad Laasphe|NW|315|50931|8425|151|
Bad Lippspringe|NW|262|51783|8817|151|
Dieburg|HE|58|49897|8846|151|
Humboldtkolonie|NW|177|50932|6995|151|t
Brackenheim|BW|131|49078|9066|150|
Künzelsau|BW|141|49282|9684|150|
Trossingen|BW|341|48077|8644|150|
Regenstauf|BY|275|49120|12130|149|
Gehrden|NI|276|52314|9600|149|
Herzberg am Harz|NI|116|51656|10339|149|
Burbach|NW|315|50751|8079|149|
Ohlsdorf|HH|121|53626|10031|149|t
Homberg (Efze)|HE|309|51030|9403|149|
Walldorf|BW|285|49306|8642|148|
Bebra|HE|135|50974|9796|148|
Schwarzenbek|SH|163|53503|10480|148|
Fritzlar|HE|309|51132|9276|148|
Zehdenick|BB|246|52978|13332|148|
Wiefelstede|NI|10|53250|8117|147|
Bergen auf Rügen|MV|355|54418|13434|147|
Langwedel|NI|350|52979|9185|147|
Oberndorf am Neckar|BW|297|48290|8572|147|
Hain-Gründau|HE|199|50243|9143|147|n
Lübben (Spreewald)|BB|56|51938|13888|147|
Stadtbergen|BY|14|48366|10846|147|
Anklam|MV|354|53856|13690|146|
Gernsbach|BW|271|48770|8343|146|
Pocking|BY|263|48402|13313|146|
Winterberg|NW|138|51192|8535|146|
Ismaning|BY|223|48233|11683|145|
Spiesen-Elversberg|SL|231|49317|7133|145|
Taucha|SN|238|51383|12483|145|
Quierschied|SL|277|49317|7050|145|
Niedernhausen|HE|288|50163|8313|144|
Lauterbach|HE|352|50636|9398|144|
Münsingen|BW|280|48411|9497|144|
Plochingen|BW|88|48711|9420|144|
Immenstadt im Allgäu|BY|243|47560|10214|144|
Isny im Allgäu|BW|272|47693|10039|144|
Kraichtal|BW|149|49146|8733|144|
Markgröningen|BW|191|48905|9081|144|
Bissendorf|NI|256|52233|8167|144|
Marienberg|SN|86|50650|13161|143|
Schriesheim|BW|285|49474|8664|143|
Breisach am Rhein|BW|39|48033|7583|143|
Niederzier|NW|70|50883|6467|143|
Bad Salzdetfurth|NI|137|52058|10006|143|
Sandhausen|BW|285|49343|8659|143|
Neckargemünd|BW|285|49389|8796|143|
Murrhardt|BW|278|48982|9570|143|
Bad Wurzach|BW|272|47908|9897|143|
Klein Reken|NW|35|51787|7044|143|n
Pegnitz|BY|24|49752|11542|142|
Sassenberg|NW|359|51992|8041|142|
Rotenburg an der Fulda|HE|135|50996|9728|142|
Brühl|BW|285|49397|8534|142|
Malsch|BW|149|48883|8333|142|
Grünberg|HE|107|50594|8959|142|
Neunkirchen|NW|315|50800|8000|142|
Barsinghausen|NI|276|52300|9450|142|
Bad Camberg|HE|188|50297|8269|141|
Ritterhude|NI|260|53183|8736|141|
Schwalbach am Taunus|HE|202|50150|8533|141|
Eppelheim|BW|285|49402|8636|141|
Hagen am Teutoburger Wald|NI|256|52196|7980|141|
Langenau|BW|2|48496|10118|141|
Schleiden|NW|89|50529|6477|141|
Schiffdorf|NI|54|53533|8650|141|
Wennigsen|NI|276|52274|9573|141|
Mindelheim|BY|348|48046|10492|141|
Altes Lager|BW|280|48418|9536|140|n
Genthin|ST|147|52407|12159|140|
Uhingen|BW|114|48705|9586|140|
Bad Wörishofen|BY|348|48007|10597|140|
Langerwehe|NW|70|50817|6350|140|
Kladow|BE|27|52454|13144|140|t
Münster|HE|58|49923|8868|140|
Edingen-Neckarhausen|BW|285|49457|8606|140|
Melsungen|HE|309|51130|9552|140|
Neustadt in Sachsen|SN|332|51028|14218|140|
Kalkar|NW|157|51739|6291|139|
Bovenden|NI|116|51588|9922|139|
Mainburg|BY|153|48642|11781|139|
Prinzenpark|NI|38|52265|10550|139|t
Bad Soden-Salmünster|HE|199|50276|9367|139|
Neuenkirchen|NW|325|52245|7372|139|
Brunsbüttel|SH|161|53896|9105|139|
Jever|NI|99|53574|7898|139|
Saarwellingen|SL|302|49354|6805|139|
Stein bei Nürnberg|BY|102|49416|11016|139|
Travemünde|SH|165|53963|10871|139|t
Roßlau|ST|61|51887|12242|139|
Belm|NI|256|52300|8133|138|
Füssen|BY|259|47571|10702|138|
Pattensen|NI|276|52264|9764|138|
Groß-Zimmern|HE|58|49874|8829|138|
Kelsterbach|HE|113|50061|8529|138|
Linnich|NW|70|50980|6270|138|
Lohfelden|HE|150|51267|9533|138|
Weilburg|HE|188|50484|8262|137|
Steinheim|NW|143|51871|9091|137|
Biedenkopf|HE|207|50911|8530|137|
Porz am Rhein|NW|287|50886|7058|137|n
Grenzach-Wyhlen|BW|194|47550|7683|137|
Hüllhorst|NW|216|52283|8667|137|
Aßlar|HE|178|50592|8463|137|
Wilsdruff|SN|332|51052|13537|137|
Erbach|HE|248|49662|8994|137|
Zeulenroda|TH|112|50653|11984|137|
Marienheide|NW|244|51083|7531|137|
Leinefelde-Worbis|TH|73|51388|10326|137|n
Hünxe|NW|367|51634|6697|137|
Rödental|BY|50|50295|11041|137|
Rellingen|SH|166|53650|9817|137|
Großenkneten|NI|252|52944|8253|136|
Schermbeck|NW|367|51683|6867|136|
Bargteheide|SH|172|53729|10267|136|
Sankt Georgen im Schwarzwald|BW|311|48127|8335|136|
Haselhorst|BE|27|52544|13237|136|t
Pößneck|TH|299|50694|11592|136|
Ratzeburg|SH|163|53700|10773|136|
Raunheim|HE|113|50013|8452|136|
Lichtenstein/Sachsen|SN|383|50757|12630|136|
Bergen|NI|46|52808|9964|136|
Lotte|NW|325|52283|7917|135|
Haßfurt|BY|127|50035|10516|135|
Lich|HE|107|50521|8816|135|
Borken|HE|309|51045|9284|135|
Denzlingen|BW|78|48067|7883|135|
Usingen|HE|139|50336|8537|135|
Hatten|NI|252|53050|8383|134|
Dorfen|BY|82|48270|12161|134|
Pritzwalk|BB|270|53150|12174|134|
Feucht|BY|242|49376|11214|134|
Bad Fallingbostel|NI|128|52866|9696|134|n
Preußisch Oldendorf|NW|216|52306|8493|134|
Grünstadt|RP|16|49563|8163|134|
Höchstadt an der Aisch|BY|85|49706|10813|134|
Thale|ST|125|51749|11041|133|
Weißenhorn|BY|227|48305|10160|133|
Eppstein|HE|202|50143|8392|133|
Büttelborn|HE|113|49903|8523|133|
Erbach|BW|2|48328|9888|133|
Sendenhorst|NW|359|51843|7830|133|
Tostedt|NI|124|53283|9717|133|
Mittegroßefehn|NI|15|53392|7566|133|n
Tauberbischofsheim|BW|201|49625|9663|132|
Jüterbog|BB|336|51996|13080|132|
Hessisch Lichtenau|HE|366|51200|9719|132|
Alsterdorf|HH|121|53611|10013|132|t
Wolfhagen|HE|150|51326|9170|132|
Schöningen|NI|132|52138|10967|132|
Pfullendorf|BW|316|47926|9258|132|
Solms|HE|178|50536|8407|132|
Schwabmünchen|BY|14|48179|10757|132|
Vöhringen|BY|227|48278|10082|132|
Hösbach|BY|13|50006|9208|132|
Meckenbeuren|BW|33|47700|9567|131|
Bad Bramstedt|SH|170|53918|9884|131|
Wadersloh|NW|359|51733|8250|131|
Langelsheim|NI|109|51938|10333|131|
Tholey|SL|322|49484|7037|131|
Wiesmoor|NI|15|53417|7733|131|
Bohmte|NI|256|52367|8317|131|
Nordstemmen|NI|137|52162|9784|131|
Treuchtlingen|BY|365|48955|10908|131|
Burladingen|BW|381|48291|9113|131|
Eichstätt|BY|74|48888|11197|131|
Ketsch|BW|285|49368|8531|131|
Herbrechtingen|BW|130|48622|10176|131|
Perleberg|BB|270|53076|11857|131|
Löningen|NI|49|52737|7758|130|
Bischofswerda|SN|23|51128|14180|130|
Tornesch|SH|166|53700|9717|130|
Bad Freienwalde|BB|218|52787|14030|130|
Velen|NW|35|51894|6988|130|
Hilpoltstein|BY|295|49190|11191|130|
Plön|SH|167|54162|10423|130|
Markranstädt|SN|184|51302|12220|130|
Wehr|BW|358|47630|7904|130|
Landau an der Isar|BY|64|48672|12693|129|
Lengede|NI|264|52205|10308|129|
Welver|NW|317|51617|7967|129|
Gräfelfing|BY|223|48119|11429|129|
Kirchhundem|NW|254|51086|8089|129|
Stahnsdorf|BB|269|52383|13217|129|
Kleinblittersdorf|SL|277|49158|7037|129|
Stollberg/Erzgebirge|SN|86|50710|12780|129|
Monschau|NW|330|50555|6240|129|
Fehmarn|SH|165|54438|11194|129|
Petershagen-Eggersdorf|BB|218|52521|13788|129|
Alpen|NW|367|51583|6517|129|
Bitburg|RP|75|49968|6527|129|
Scheeßel|NI|294|53167|9483|129|
Altötting|BY|6|48225|12677|129|
Neustadt an der Donau|BY|153|48807|11770|128|
Trebur|HE|113|49926|8407|128|
Östringen|BW|149|49219|8712|128|
Asperg|BW|191|48905|9135|128|
Eggenfelden|BY|296|48405|12758|128|
Buchheim|NW|177|50952|7021|128|t
Winsen (Aller)|NI|46|52683|9914|128|
Sulingen|NI|62|52684|8810|128|
Bad Urach|BW|280|48491|9400|128|
Bad Dürrheim|BW|311|48021|8531|128|
Mering|BY|1|48266|10985|128|
Cremlingen|NI|375|52250|10650|128|
Krumbach|BY|117|48242|10363|128|
Eching|BY|96|48300|11617|128|
St. Georg|HH|121|53555|10012|128|t
Sulz am Neckar|BW|297|48362|8633|127|
Lappersdorf|BY|275|49047|12091|127|
Lorsch|HE|26|49650|8567|127|
Ubstadt-Weiher|BW|149|49163|8632|127|
Quakenbrück|NI|256|52675|7950|127|
Neubiberg|BY|223|48077|11658|127|
Peißenberg|BY|362|47805|11070|126|
Oelsnitz|SN|353|50415|12170|126|
Kaufungen|HE|150|51281|9619|126|
Buch|BE|27|52635|13497|126|t
Wolgast|MV|354|54053|13772|126|
Erlensee|HE|199|50163|8978|126|
Langenselbold|HE|199|50177|9040|126|
Twistringen|NI|62|52799|8642|126|
Dinklage|NI|349|52662|8124|126|
Neutraubling|BY|275|48987|12201|126|
Friedland|NI|116|51419|9918|126|
Zeven|NI|294|53297|9277|126|
Bopfingen|BW|258|48858|10354|126|
Halensee|BE|27|52490|13296|126|t
Schmölln|TH|3|50897|12353|126|
Am Hagenring|NI|38|52273|10542|126|t
Neuenrade|NW|219|51283|7782|126|
Gaildorf|BW|314|49000|9770|125|
Abensberg|BY|153|48817|11850|125|
Haselünne|NI|79|52674|7485|125|
Rommerskirchen|NW|283|51033|6683|125|
Mettingen|NW|325|52317|7783|125|
Hauzenberg|BY|263|48650|13626|125|
Wernau|BW|88|48693|9415|125|
Maisach|BY|101|48217|11267|125|
Wickede|NW|317|51496|7866|125|
Grafing bei München|BY|72|48046|11968|124|
Demmin|MV|209|53908|13031|124|
Mülsen|SN|383|50750|12567|124|
Markdorf|BW|33|47719|9390|124|
Gladenbach|HE|207|50768|8581|124|
Burgstädt|SN|217|50913|12806|124|
Barßel|NI|49|53170|7750|124|
Beelitz|BB|269|52238|12971|124|
Oberhaching|BY|223|48024|11597|124|
Spaichingen|BW|341|48075|8735|124|
Wächtersbach|HE|199|50255|9296|124|
Neustadt an der Aisch|BY|232|49580|10611|124|
Schongau|BY|362|47812|10897|124|
Wünnenberg|NW|262|51520|8699|124|n
Wittingen|NI|108|52727|10736|124|
Hersbruck|BY|242|49511|11432|124|
Plattling|BY|59|48779|12875|123|
Mutterstadt|RP|286|49441|8356|123|
Wasserburg am Inn|BY|291|48052|12223|123|
Drochtersen|NI|323|53710|9385|123|
Barsbüttel|SH|172|53567|10167|123|
Zella-Mehlis|TH|307|50656|10660|123|
Philippsburg|BW|149|49232|8461|123|
Harsefeld|NI|323|53454|9503|123|
Montabaur|RP|369|50436|7823|123|
Niefern-Öschelbronn|BW|81|48917|8783|123|
Harsum|NI|137|52210|9965|123|
Tiergarten|BE|27|52517|13367|123|t
Drolshagen|NW|254|51024|7774|123|
Regen|BY|274|48972|13128|122|
Mömbris|BY|13|50069|9164|122|
Langgöns|HE|107|50500|8667|122|
Balve|NW|219|51332|7864|122|
Garrel|NI|49|52950|8017|122|
Oelsnitz/Erzgebirge|SN|86|50726|12701|122|
Feuchtwangen|BY|12|49163|10338|122|
Altenstadt|HE|370|50288|8944|122|
Issum|NW|157|51533|6433|122|
Hemsbach|BW|285|49591|8648|122|
Ilsede|NI|264|52263|10199|122|
Röthenbach an der Pegnitz|BY|242|49483|11241|122|
Ottersberg|NI|350|53110|9144|122|
Roßdorf|HE|58|49860|8762|121|
Sankt Leon-Rot|BW|285|49266|8618|121|
Fuldatal|HE|150|51383|9567|121|
Hildburghausen|TH|136|50426|10732|121|
Bretzfeld|BW|141|49179|9438|121|
Weststadt|MV|313|53635|11396|121|t
Kirchheim bei München|BY|223|48177|11756|121|
Höhenberg|NW|177|50933|7041|121|t
Olfen|NW|52|51708|7379|121|
Hadamar|HE|188|50446|8042|121|
Tamm|BW|191|48920|9116|121|
Hagenow|MV|193|53431|11192|121|
Glückstadt|SH|171|53789|9426|121|
Pasewalk|MV|354|53506|13990|121|
Walldürn|BW|226|49584|9366|121|
Ludwigslust|MV|193|53329|11497|121|
Peiting|BY|362|47796|10930|121|
Wentorf bei Hamburg|SH|163|53500|10250|121|
Burglengenfeld|BY|310|49204|12044|120|
Scharbeutz|SH|165|54033|10750|120|
Gerstetten|BW|130|48622|10020|120|
Bischofsheim|HE|113|49994|8367|120|
Überherrn|SL|302|49242|6698|120|
Havixbeck|NW|52|51983|7417|120|
Bad Windsheim|BY|232|49503|10415|120|
Titisee-Neustadt|BW|39|47921|8191|120|
Schönefeld|BB|56|52389|13504|120|
Jork|NI|323|53532|9681|120|
Hammelburg|BY|17|50116|9891|120|
Bad Belzig|BB|269|52142|12593|119|n
Ettenheim|BW|255|48257|7812|119|
Fuhlsbüttel|HH|121|53635|10016|119|t
Buchloe|BY|259|48037|10726|119|
Murnau am Staffelsee|BY|103|47681|11201|119|
Rielasingen-Worblingen|BW|159|47735|8840|119|
Geisenheim|HE|288|49985|7968|119|
Schöneiche bei Berlin|BB|249|52473|13692|119|
Kall|NW|89|50542|6563|119|
Siemensstadt|BE|27|52540|13263|118|t
Pfarrkirchen|BY|296|48432|12938|118|
Teningen|BW|78|48130|7812|118|
Besigheim|BW|191|48998|9143|118|
Osterhofen|BY|59|48700|13022|118|
Gardelegen|ST|5|52525|11395|118|
Kronshagen|SH|168|54333|10083|118|
Neustadt|HH|121|53552|9986|118|t
Weinsberg|BW|131|49151|9288|118|
Wilkau-Haßlau|SN|383|50675|12515|118|
Rosdorf|NI|116|51500|9900|118|
Lauenburg/Elbe|SH|163|53372|10556|118|
Recke|NW|325|52369|7721|118|
Blaubeuren|BW|2|48412|9784|117|
Bad Lauterberg im Harz|NI|116|51633|10470|117|
Lehre|NI|132|52333|10667|117|
Bestwig|NW|138|51361|8401|117|
Gärtringen|BW|43|48642|8901|117|
Schalksmühle|NW|219|51241|7528|117|
Erkner|BB|249|52420|13754|117|
Rosbach vor der Höhe|HE|370|50303|8690|117|
Rudersberg|BW|278|48885|9529|117|
Dinkelsbühl|BY|12|49069|10320|117|
Wald-Michelbach|HE|26|49570|8832|117|
Zschopau|SN|86|50748|13077|117|
Billerbeck|NW|52|51978|7293|116|
Graben-Neudorf|BW|149|49167|8492|116|
Ostheim|NW|177|50931|7044|116|t
Zetel|NI|99|53417|7983|116|
Neuenburg am Rhein|BW|39|47814|7560|116|
Trostberg an der Alz|BY|338|48028|12558|116|n
Durmersheim|BW|271|48933|8267|116|
Bad Sassendorf|NW|317|51583|8167|116|
Eichenau|BY|101|48167|11317|116|
Grunewald|BE|27|52483|13266|116|t
Morsbach|NW|244|50867|7728|116|
Holzgerlingen|BW|43|48640|9012|116|
Dossenheim|BW|285|49450|8675|116|
Linkenheim-Hochstetten|BW|149|49132|8412|115|
Harrislee|SH|169|54800|9383|115|
Poing|BY|72|48170|11819|115|
Werther|NW|118|52078|8418|115|
Burgthann|BY|242|49352|11312|115|
Schotten|HE|352|50504|9125|115|
Gundelfingen|BW|39|48042|7866|115|
Bad Doberan|MV|292|54107|11900|115|
Möhnesee|NW|317|51500|8133|115|
Münchberg|BY|140|50190|11788|115|
Bad Iburg|NI|256|52155|8042|115|
Zwönitz|SN|86|50630|12810|115|
Heddesheim|BW|285|49506|8604|115|
Großräschen|BB|247|51588|14011|115|
Braunfels|HE|178|50516|8389|115|
Hirschaid|BY|21|49818|10989|115|
Velten|BB|246|52692|13175|114|
Ochsenfurt|BY|380|49664|10062|114|
Gangelt|NW|162|50992|5998|114|
Nörvenich|NW|70|50806|6640|114|
Bad Dürrenberg|ST|300|51296|12066|114|
Ladenburg|BW|285|49473|8609|114|
Schüttorf|NI|111|52323|7222|114|
Neuhausen auf den Fildern|BW|88|48683|9283|114|
Waltershausen|TH|110|50898|10558|114|
Friedrichsthal|SL|277|49328|7096|114|
Eisenberg|TH|298|50969|11902|114|
Ergolding|BY|181|48576|12171|114|
Neuhof|HE|100|50453|9618|114|
Lorch|BW|258|48798|9691|114|
Vienenburg|NI|109|51952|10564|114|
Vilsbiburg|BY|181|48453|12356|114|
Roding|BY|47|49194|12520|114|
Westerkappeln|NW|325|52317|7883|113|
Raubling|BY|291|47790|12111|113|
Gemünden am Main|BY|200|50050|9706|113|
Schwarzenbach an der Saale|BY|140|50223|11935|113|
Steinheim am der Murr|BW|191|48968|9277|113|n
Marpingen|SL|322|49452|7058|113|
Altdorf|BY|221|48154|12184|113|n
Miesbach|BY|214|47789|11834|113|
Rodenbach|HE|199|50150|9033|113|
Calbe|ST|305|51907|11775|113|
Poll|NW|177|50913|6991|113|t
Welzheim|BW|278|48877|9634|113|
Steinau an der Straße|HE|199|50314|9463|113|
Rüthen|NW|317|51491|8436|112|
Lügde|NW|190|51958|9247|112|
Oberschleißheim|BY|223|48250|11567|112|
Dassel|NI|240|51802|9689|112|
Brand-Erbisdorf|SN|217|50866|13323|112|
Geeste|NI|79|52600|7267|112|
Lichtenau|NW|262|51617|8897|112|
Altensteig|BW|45|48586|8604|112|
Emstek|NI|49|52833|8150|112|
Isselburg|NW|35|51832|6464|112|
Manching|BY|265|48717|11494|112|
Gengenbach|BW|255|48405|8014|112|
Felsberg|HE|309|51138|9421|112|
Raesfeld|NW|35|51767|6850|112|
Meitingen|BY|14|48546|10852|112|
Riehl|NW|177|50967|6976|111|t
Fürth|HE|26|49651|8785|111|
Bockenem|NI|137|52010|10132|111|
Salem|BW|33|47763|9290|111|
Olbernhau|SN|86|50659|13342|111|
Kissing|BY|1|48304|10971|111|
Morbach|RP|28|49808|7127|111|
Flöha|SN|217|50856|13074|111|
Meßstetten|BW|381|48183|8966|111|
Bad Schwalbach|HE|288|50142|8070|111|
Niesky|SN|115|51292|14821|111|
Rothenburg ob der Tauber|BY|12|49379|10187|111|
Bad Gandersheim|NI|240|51872|10025|110|
Sinzheim|BW|271|48767|8167|110|
Stelle|NI|124|53384|10111|110|
Essenbach|BY|181|48613|12218|110|
Lauffen am Neckar|BW|131|49073|9146|110|
Jessen|ST|373|51793|12958|110|n
Donzdorf|BW|114|48685|9810|110|
Schwaigern|BW|131|49145|9055|110|
Eichenzell|HE|100|50495|9697|110|
Ebersberg|BY|72|48077|11971|110|
Herzberg (Elster)|BB|76|51687|13220|110|
Hasbergen|NI|256|52238|7961|110|
Lauingen (Donau)|BY|63|48568|10427|110|
Marktheidenfeld|BY|200|49845|9604|110|
Ueckermünde|MV|354|53738|14045|110|
Rath|NW|289|50924|7093|110|t
Rheinau|BW|255|48666|7937|109|
Apen|NI|10|53217|7800|109|
Sassenburg|NI|108|52517|10633|109|
Rheinau|BW|271|48872|8191|109|t
Grevesmühlen|MV|239|53863|11192|109|
Wolnzach|BY|265|48604|11626|109|
Dippoldiswalde|SN|332|50896|13669|109|
Wietmarschen|NI|111|52518|7134|109|
Rehburg-Loccum|NI|236|52470|9200|108|
Bad Liebenwerda|BB|76|51518|13395|108|
Bad Abbach|BY|153|48938|12045|108|
Merchweiler|SL|231|49350|7050|108|
Wolmirstedt|ST|44|52249|11630|108|
Alt-Treptow|BE|27|52489|13459|108|t
Markt Schwaben|BY|72|48190|11869|108|
Laichingen|BW|2|48489|9686|108|
Bannewitz|SN|332|50993|13717|108|
Anröchte|NW|317|51567|8333|108|
Gaimersheim|BY|74|48807|11368|108|
Grünwald|BY|223|48040|11523|108|
Haigerloch|BW|381|48366|8804|108|
Diez|RP|284|50374|8007|108|
Malente|SH|165|54172|10560|108|
Nußloch|BW|285|49324|8696|108|
Visselhövede|NI|294|52986|9583|108|
Bohnsdorf|BE|27|52394|13573|108|t
Böhl-Iggelheim|RP|286|49381|8304|107|
Boizenburg|MV|193|53382|10724|107|
Sassnitz|MV|355|54516|13644|107|
Waldkirchen|BY|98|48733|13601|107|
Burgkirchen an der Alz|BY|6|48168|12732|107|
Lankow|MV|193|53650|11369|107|t
Aerzen|NI|122|52050|9259|107|
Plänterwald|BE|27|52481|13473|107|t
Limburgerhof|RP|286|49424|8392|107|
Ruppichteroth|NW|287|50844|7484|107|
Michendorf|BB|269|52314|13030|107|
Schwieberdingen|BW|191|48876|9074|107|
Reiskirchen|HE|107|50600|8833|107|
Nideggen|NW|70|50693|6484|107|
Leutenbach|BW|278|48888|9393|107|
Eningen unter Achalm|BW|280|48487|9260|107|
Ostrhauderfehn|NI|183|53133|7617|106|
Nohfelden|SL|322|49587|7143|106|
Maxhütte-Haidhof|BY|310|49200|12092|106|
Werneck|BY|312|49982|10099|106|
Grimmen|MV|355|54112|13040|106|
Kloster Lehnin|BB|269|52320|12743|106|
Torgelow|MV|354|53634|14014|106|
Ostbevern|NW|359|52040|7842|106|
Kriftel|HE|202|50084|8470|106|
Langenzenn|BY|102|49495|10792|106|
Bad Staffelstein|BY|187|50102|11001|106|
Birkenfeld|BW|81|48867|8633|106|
Friedeburg|NI|374|53450|7833|106|
Salzhemmendorf|NI|122|52067|9587|106|
Ossendorf|NW|177|50971|6906|105|t
Leingarten|BW|131|49146|9117|105|
Gemeinde Friedland|NI|116|51417|9933|105|n
Mörlenbach|HE|26|49599|8735|105|
Betzdorf|RP|4|50791|7872|105|
Penig|SN|217|50933|12704|105|
Dierkow-Neu|MV|293|54106|12168|105|t
Oberderdingen|BW|149|49066|8803|105|
Planegg|BY|223|48107|11425|105|
Blumberg|BW|311|47841|8533|105|
Unterföhring|BY|223|48192|11643|105|
Kirchlinteln|NI|350|52942|9318|104|
Luckau|BB|56|51852|13707|104|
Korb|BW|278|48843|9363|104|
Weinböhla|SN|210|51167|13567|104|
Gottmadingen|BW|159|47735|8777|104|
Mülheim-Kärlich|RP|208|50385|7499|104|
Niederschöneweide|BE|27|52456|13516|104|t
Lößnitz|SN|86|50622|12732|104|
Herxheim am Berg|RP|16|49509|8179|104|
Möglingen|BW|191|48887|9127|104|
Feldkirchen-Westerham|BY|291|47908|11843|103|
Riedlingen|BW|29|48155|9476|103|
Brieselang|BB|126|52583|13000|103|
Kümmersbruck|BY|9|49419|11888|103|
Denkendorf|BW|88|48696|9317|103|
Mengenich|NW|281|50978|6867|103|t
Kirkel|SL|303|49283|7233|103|
Zwiesel|BY|274|49017|13238|103|
Birkenau|HE|26|49562|8707|103|
Wunsiedel|BY|378|50039|12003|102|
Veitshöchheim|BY|380|49833|9882|102|
Kyritz|BB|261|52942|12397|102|
Bogen|BY|328|48911|12690|102|
Hambühren|NI|46|52633|9983|102|
Schlitz|HE|352|50674|9561|102|
Bad Nenndorf|NI|306|52337|9379|102|
Nordkirchen|NW|52|51738|7522|102|
Kolkwitz|BB|321|51750|14250|102|
Rutesheim|BW|43|48808|8945|102|
Erlenbach am Main|BY|215|49803|9163|102|
Laubach|HE|107|50542|8990|102|
Mengen|BW|316|48050|9330|102|
Engen|BW|159|47855|8773|101|
Schönaich|BW|43|48659|9060|101|
Wildberg|BW|45|48623|8745|101|
Bad Orb|HE|199|50228|9348|101|
Hilter am Teutoburger Wald|NI|256|52136|8147|101|
Steinbach am Taunus|HE|139|50168|8573|101|n
Heubach|BW|258|48793|9934|101|
Süßen|BW|114|48679|9755|101|
Cadolzburg|BY|102|49457|10853|101|
Doberlug-Kirchhain|BB|76|51626|13562|101|
Wendeburg|NI|264|52330|10392|101|
Büdelsdorf|SH|168|54318|9673|101|
Lollar|HE|107|50646|8705|101|
Weeze|NW|157|51627|6198|101|
Steinen|BW|194|47644|7739|101|
Obernkirchen|NI|306|52272|9129|101|
Bobenheim-Roxheim|RP|286|49588|8358|101|
Premnitz|BB|126|52532|12348|101|
Rödinghausen|NW|133|52250|8483|101|
Oftersheim|BW|285|49365|8583|101|
Ottendorf-Okrilla|SN|23|51183|13833|100|
Wellingsbüttel|HH|121|53641|10080|100|t
Zeuthen|BB|56|52348|13622|100|
Aulendorf|BW|272|47951|9637|100|
Prien am Chiemsee|BY|291|47856|12346|100|
Rehau|BY|140|50249|12034|100|
Roßtal|BY|102|49396|10888|100|
Dießen am Ammersee|BY|180|47951|11103|100|
Goldbach|BY|13|50000|9184|100|
Weil im Schönbuch|BW|43|48623|9064|100|
Ainring|BY|25|47813|12940|100|
Höchst im Odenwald|HE|248|49800|8999|100|
Diedorf|BY|14|48353|10782|100|
Eisenberg|RP|66|49559|8072|100|
Herrsching am Ammersee|BY|324|47999|11177|100|
Simbach am Inn|BY|296|48266|13023|99|
Altusried|BY|243|47804|10214|99|
Fürstenau|NI|256|52517|7677|99|
Oldenburg in Holstein|SH|165|54296|10902|99|
Rüdesheim am Rhein|HE|288|49979|7924|99|
Tangermünde|ST|326|52545|11976|99|
Giesen|NI|137|52197|9899|99|
Königsbach-Stein|BW|81|48966|8606|99|
Augustdorf|NW|190|51909|8732|98|
Runkel|HE|188|50406|8155|98|
Adendorf|NI|197|53282|10438|98|
Vetschau|BB|247|51786|14079|98|
Bergstedt|HH|121|53671|10127|98|t
Kaufering|BY|180|48091|10879|98|
Hohenhameln|NI|264|52258|10064|98|
Kranenburg|NW|157|51783|6017|97|
Altenberge|NW|325|52050|7467|97|
Höhr-Grenzhausen|RP|369|50435|7669|97|
Bleckede|NI|197|53290|10734|97|
Oberstdorf|BY|243|47407|10279|97|
Hohenmölsen|ST|42|51158|12100|97|
Geisenfeld|BY|265|48684|11612|97|
Altenholz|SH|168|54400|10133|97|
Bad Ems|RP|284|50335|7714|97|
Wallerfangen|SL|302|49328|6711|97|
Kirchzarten|BW|39|47967|7950|97|
Brandis|SN|184|51336|12610|97|
Altenbeken|NW|262|51764|8942|97|
Nalbach|SL|302|49383|6783|97|
Waidmannslust|BE|27|52607|13320|97|t
Borgentreich|NW|143|51569|9241|97|
Dörverden|NI|350|52850|9233|97|
Elsterwerda|BB|76|51460|13520|96|
Bad König|HE|248|49743|9008|96|
Lüchow|NI|196|52968|11154|96|
Kappeln|SH|169|54661|9931|96|
Rothenburg|NI|38|52244|10478|96|t
Furtwangen im Schwarzwald|BW|311|48052|8207|96|
Egelsbach|HE|250|49968|8663|96|
Weilheim an der Teck|BW|88|48616|9538|96|
Herbolzheim|BW|78|48219|7778|96|
Meuselwitz|TH|3|51043|12299|96|
Emsbüren|NI|79|52400|7300|96|
Pliezhausen|BW|280|48559|9208|96|
Bad Liebenzell|BW|45|48774|8730|96|
Miltenberg|BY|215|49704|9267|96|
Wölfersheim|HE|370|50400|8817|96|
Ostercappeln|NI|256|52350|8233|96|
Volkach|BY|156|49864|10228|95|
Elze|NI|137|52123|9736|95|
Burgau|BY|117|48432|10410|95|
Everswinkel|NW|359|51926|7847|95|
Bad Wildbad im Schwarzwald|BW|45|48751|8550|95|
Plüderhausen|BW|278|48799|9596|95|
Petritor - Ost|NI|38|52268|10507|95|t
Weingarten|BW|149|49055|8527|95|
Stephanskirchen|BY|291|47854|12186|95|
Wahlstedt|SH|170|53952|10206|95|
Tecklenburg|NW|325|52220|7814|95|
Storkow|BB|249|52257|13933|95|n
Teterow|MV|292|53775|12575|95|
Falkenstein/Vogtland|SN|353|50478|12371|95|
Barmstedt|SH|166|53792|9767|95|
Tutzing|BY|324|47909|11280|95|
Barntrup|NW|190|51990|9116|95|
Hainichen|SN|217|50970|13123|95|
Ehringshausen|HE|178|50600|8383|95|
Gnarrenburg|NI|294|53383|9000|95|
Köngen|BW|88|48683|9367|94|
Helmbrechts|BY|140|50236|11716|94|
Liebenburg|NI|109|52022|10432|94|
Furth im Wald|BY|47|49310|12842|94|
Höhenkirchen-Siegertsbrunn|BY|223|48019|11719|94|
Wetter|HE|207|50902|8724|94|
Nordwalde|NW|325|52083|7483|94|
Schieder-Schwalenberg|NW|190|51877|9195|94|
Wannsee|BE|27|52419|13155|94|t
Lenggries|BY|19|47683|11567|94|
Oberhausen-Rheinhausen|BW|149|49274|8472|94|
Nonnweiler|SL|322|49608|6970|94|
Worpswede|NI|260|53217|8933|94|
Fehrbellin|BB|261|52814|12764|94|
Tirschenreuth|BY|337|49883|12331|94|
Weilmünster|HE|188|50431|8377|94|
Kirchberg|SN|383|50622|12524|94|
Steinfeld (Oldenburg)|NI|349|52586|8214|93|
Töging am Inn|BY|6|48260|12585|93|
Wehrheim|HE|139|50300|8567|93|
Gernsheim|HE|113|49753|8489|93|
Heilsbronn|BY|12|49336|10787|93|
Höchberg|BY|380|49784|9882|93|
Sande|NI|99|53505|8014|93|
Kirchen|RP|4|50808|7886|93|
Karlsdorf-Neuthard|BW|149|49135|8530|93|
Bisingen|BW|381|48310|8917|93|
Neuenstadt am Kocher|BW|131|49235|9332|93|
Elsfleth|NI|368|53238|8457|93|
Heiligenhafen|SH|165|54370|10980|93|
Waldfeucht|NW|162|51066|5988|93|
Eslohe|NW|138|51254|8169|93|
Alsbach-Hähnlein|HE|58|49739|8596|93|
Calau|BB|247|51744|13953|92|
Barth|MV|355|54364|12725|92|
Schwaikheim|BW|278|48877|9350|92|
Hirschberg an der Bergstraße|BW|285|49507|8657|92|
Aidlingen|BW|43|48678|8895|92|
Dettingen an der Erms|BW|280|48531|9345|92|
Dissen am Teutoburger Wald|NI|256|52116|8200|92|
Markt Indersdorf|BY|55|48361|11378|92|
Werlte|NI|79|52850|7683|92|
Aken|ST|11|51853|12045|92|
Nittendorf|BY|275|49025|11961|92|
Breckerfeld|NW|80|51259|7468|92|
Großrosseln|SL|277|49203|6842|92|
Plankstadt|BW|285|49394|8596|92|
Reinhausen|BY|275|49031|12113|92|t
Westhagen|NI|376|52404|10739|92|t
Trebbin|BB|336|52217|13225|91|
Treuen|SN|353|50542|12303|91|
Nersingen|BY|227|48428|10124|91|
Kirchseeon|BY|72|48071|11889|91|
Visbek|NI|349|52833|8317|91|
Ortenberg|HE|370|50356|9056|91|
Bad Laer|NI|256|52100|8083|91|
Glienicke/Nordbahn|BB|246|52634|13326|91|
Schlangen|NW|190|51810|8846|91|
Rangsdorf|BB|336|52291|13420|91|
Klingenthal/Sachsen|SN|353|50360|12465|91|
Timmendorfer Strand|SH|165|53995|10777|91|
Vettweiß|NW|70|50733|6600|91|
Neustadt (Hessen)|HE|207|50850|9117|91|
Osternienburger Land|ST|11|51800|12017|91|n
Sebnitz|SN|332|50975|14276|91|
Rheinsberg|BB|261|53100|12899|91|
Goldenstedt|NI|349|52788|8432|91|
Kenzingen|BW|78|48196|7770|90|
Auerbach in der Oberpfalz|BY|9|49692|11633|90|
Willstätt|BW|255|48541|7893|90|
Magstadt|BW|43|48745|8967|90|
Waltenhofen|BY|243|47673|10307|90|
Schmitten|HE|139|50267|8450|90|
Reichelsheim|HE|248|49712|8839|90|
Endingen am Kaiserstuhl|BW|78|48142|7700|90|
Gudensberg|HE|309|51177|9368|90|
Unterhausen|BW|280|48430|9255|90|n
Bad Lausick|SN|184|51145|12644|90|
Südlohn|NW|35|51933|6867|90|
Querfurt|ST|300|51381|11600|90|
Teisendorf|BY|25|47849|12819|90|
Steinheim am Albuch|BW|130|48691|10064|90|
Großhansdorf|SH|172|53667|10283|90|
Memmelsdorf|BY|21|49930|10959|90|
Waldheim|SN|217|51073|13020|90|
Dielheim|BW|285|49284|8738|89|
Bad Düben|SN|238|51592|12585|89|
Rosenthal|BE|27|52600|13378|89|t
Landstuhl|RP|148|49413|7570|89|
Delligsen|NI|142|51941|9803|89|
Schleiz|TH|299|50579|11810|89|
Westerland|SH|164|54908|8303|89|
Bad Breisig|RP|0|50505|7289|89|
Vallendar|RP|208|50396|7624|89|
Wertingen|BY|63|48563|10682|89|
Biblis|HE|26|49692|8459|89|
Ebersbach/Sachsen|SN|115|51008|14586|89|
Ochsenhausen|BW|29|48070|9950|89|
Rahnsdorf|BE|27|52441|13687|89|t
Rothenburgsort|HH|121|53535|10041|89|t
Bockhorn|NI|99|53400|8017|89|
Weinberg|NI|38|52257|10474|89|t
Bad Sooden-Allendorf|HE|366|51271|9975|89|
Reinsdorf|SN|383|50698|12556|89|
Florstadt|HE|370|50317|8867|89|
Zwenkau|SN|184|51219|12330|89|
Pfedelbach|BW|141|49178|9505|88|
Grafenau|BY|98|48858|13397|88|
Obernburg am Main|BY|215|49836|9131|88|
Eil|NW|289|50894|7080|88|n
Flieden|HE|100|50424|9567|88|
Frickenhausen|BW|88|48594|9360|88|
Bad Frankenhausen|TH|176|51356|11100|88|
Willebadessen|NW|143|51626|9037|88|
Hemmoor|NI|54|53687|9155|88|
Mendig|RP|208|50367|7283|88|
Altlandsberg|BB|218|52565|13728|88|
Waldenbuch|BW|43|48638|9133|88|
Huy-Neinstedt|ST|125|51966|10915|87|
Lienen|NW|325|52150|7983|87|
Garching an der Alz|BY|6|48134|12582|87|
Schaafheim|HE|58|49924|9009|87|
Freisen|SL|322|49550|7250|87|
Blankenheim|NW|89|50433|6650|87|
Großenlüder|HE|100|50592|9542|87|
Kirn|RP|18|49789|7458|87|
Osthofen|RP|7|49704|8324|87|
Borgholzhausen|NW|118|52103|8302|87|
Naunhof|SN|184|51278|12588|87|
Niebüll|SH|164|54787|8828|87|
Neuötting|BY|6|48241|12690|87|
Meßkirch|BW|316|47995|9115|87|
Bad Endbach|HE|207|50750|8500|87|
Mittenwalde|BB|56|52260|13540|87|
Elsenfeld|BY|215|49843|9164|87|
Schömberg|BW|45|48787|8645|87|
Bayenthal|NW|177|50912|6968|87|t
Dörentrup|NW|190|52041|9003|87|
Bad Bevensen|NI|344|53079|10581|87|
Berching|BY|229|49107|11441|86|
Schellerten|NI|137|52185|10102|86|
Schwarzenbruck|BY|242|49358|11243|86|
Taufkirchen (Vils)|BY|82|48350|12132|86|
Treuenbrietzen|BB|269|52098|12873|86|
Viechtach|BY|274|49080|12886|86|
Ahrensbök|SH|165|54009|10574|86|
Hermannsburg|NI|46|52832|10090|86|
Hemau|BY|275|49054|11782|86|
Sontra|HE|366|51072|9936|86|
Hardegsen|NI|240|51652|9830|86|
Uedem|NW|157|51665|6274|86|
Kißlegg|BW|272|47789|9884|86|
Sonsbeck|NW|367|51607|6379|86|
Liederbach am Taunus|HE|202|50122|8494|86|
Haibach|BY|13|49964|9207|86|
Budenheim|RP|204|50017|8167|85|
Urbach|BW|278|48817|9577|85|
Hohenbrunn|BY|223|48048|11702|85|
Pullach im Isartal|BY|223|48061|11522|85|
Hellenthal|NW|89|50483|6433|85|
Zorneding|BY|72|48084|11824|85|
Freystadt|BY|229|49200|11330|85|
Wissen|RP|4|50779|7735|85|
Rimbach|HE|26|49625|8763|85|
Weida|TH|112|50774|12060|85|
Daun|RP|356|50197|6829|85|
Laufenburg|BW|358|47565|8060|85|
Nörten-Hardenberg|NI|240|51629|9936|85|
Nieder-Olm|RP|204|49912|8205|85|
Dornstadt|BW|2|48467|9944|85|
Ichenhausen|BY|117|48371|10307|84|
Coswig|ST|373|51886|12450|84|
Bellheim|RP|106|49198|8279|84|
Borsdorf|SN|184|51350|12533|84|
Hallstadt|BY|21|49929|10875|84|
Nittenau|BY|310|49194|12267|84|
Beeskow|BB|249|52173|14246|84|
Titz|NW|70|51006|6425|84|
Groß Kreutz|BB|269|52403|12779|84|
Naila|BY|140|50330|11705|84|
Warnemünde|MV|292|54177|12084|84|t
Rain|BY|65|48690|10916|84|
Bad Griesbach im Rottal|BY|263|48452|13193|84|
Dannenberg|NI|196|53097|11090|84|n
Arnstein|BY|200|49978|9970|84|
Kleinostheim|BY|13|50000|9067|84|
Gomaringen|BW|342|48454|9096|84|
Kandel|RP|106|49083|8197|83|
Mainaschaff|BY|13|49982|9090|83|
Oberkochen|BW|258|48784|10105|83|
Söhlde|NI|137|52189|10232|83|
Wilhelmitor - Süd|NI|38|52251|10511|83|t
Staufenberg|HE|107|50662|8732|83|
Reinfeld (Holstein)|SH|172|53832|10491|83|
Schwaig|BY|242|49470|11201|83|
Spelle|NI|79|52367|7467|83|
Meinersen|NI|108|52474|10352|83|
Bad Schussenried|BW|29|48005|9657|83|
Möckmühl|BW|131|49325|9358|83|
Paulsstadt|MV|313|53633|11404|82|t
Großbottwar|BW|191|49002|9294|82|
Kueps Oberfranken|BY|173|50193|11276|82|n
Kusterdingen|BW|342|48523|9120|82|
Algermissen|NI|137|52253|9969|82|
Medebach|NW|138|51197|8706|82|
Heek|NW|35|52117|7100|82|
Neresheim|BW|258|48755|10330|82|
Wetzendorf|BY|241|49471|11042|82|t
Hilzingen|BW|159|47767|8783|82|
Bad Sachsa|NI|116|51595|10556|82|
Neunkirchen am Brand|BY|91|49612|11130|82|
Frielendorf|HE|309|50971|9323|82|
Schnaittach|BY|242|49560|11343|82|
Efringen-Kirchen|BW|194|47650|7567|82|
Selters|HE|188|50517|8290|82|n
Schonungen|BY|312|50050|10308|82|
Siegsdorf|BY|338|47823|12643|82|
Wietze|NI|46|52650|9833|82|
Dornstetten|BW|97|48472|8498|82|
Ilsfeld|BW|131|49056|9246|82|
Wriezen|BB|218|52721|14134|82|
Langenberg|NW|118|51772|8318|82|
Malchin|MV|209|53740|12765|82|
Althengstett|BW|45|48723|8794|82|
Essen (Oldenburg)|NI|49|52723|7937|81|
Hausham|BY|214|47747|11841|81|
Roetgen|NW|330|50650|6200|81|
Mühlhausen|BW|285|49249|8727|81|
Neunburg vorm Wald|BY|310|49348|12386|81|
Schöppingen|NW|35|52100|7233|81|
Sulzbach|HE|202|50134|8528|81|
Heiden|NW|35|51833|6933|81|
Bützow|MV|292|53848|11983|81|
Bühlertal|BW|271|48686|8189|81|
Lengenfeld|SN|353|50569|12364|81|
Aspach|BW|278|48967|9400|81|
Wenzenbach|BY|275|49076|12200|81|
Ottobeuren|BY|348|47941|10300|80|
Moritzburg|SN|210|51159|13680|80|
Ramstein-Miesenbach|RP|148|49444|7555|80|
Hallbergmoos|BY|96|48328|11751|80|
Kandern|BW|194|47714|7662|80|
Ballenstedt|ST|125|51719|11233|80|
Heikendorf|SH|167|54367|10200|80|
Allersberg|BY|295|49251|11237|80|
Oberstenfeld|BW|191|49026|9321|80|
Reichenbach an der Fils|BW|88|48710|9464|80|
Dietmannsried|BY|243|47808|10290|80|
Zell|BW|271|48692|8063|80|n
Uhldingen-Mühlhofen|BW|33|47733|9250|80|
Kirchheimbolanden|RP|66|49662|8015|80|
Mittenwald|BY|103|47442|11262|79|
Heringen (Werra)|HE|135|50888|10007|79|
Münnerstadt|BY|17|50246|10202|79|
Frohburg|SN|184|51057|12558|79|
Simmern|RP|282|49982|7524|79|
Niederwerrn|BY|312|50062|10183|79|
Elz|HE|188|50417|8033|79|
Egestorf|NI|276|52286|9517|79|n
Bersenbrück|NI|256|52552|7948|79|
Lenningen|BW|88|48550|9477|79|
Löffingen|BW|39|47884|8344|79|
Strullendorf|BY|21|49844|10972|79|
Kellinghusen|SH|171|53952|9720|79|
Rülzheim|RP|106|49153|8293|79|
Coppenbrügge|NI|122|52118|9549|79|
Nettersheim|NW|89|50494|6629|79|
Wettringen|NW|325|52209|7319|78|
Burkardroth|BY|17|50271|9992|78|
Pfronten|BY|259|47582|10550|78|
Gundelfingen an der Donau|BY|63|48554|10372|78|
Gedern|HE|370|50425|9198|78|
Schipkau|BB|247|51518|13897|78|
Homberg (Ohm)|HE|352|50731|8996|78|
Oststeinbek|SH|172|53543|10169|78|
Grömitz|SH|165|54150|10967|78|
Winterbach|BW|278|48799|9479|78|
Neuendettelsau|BY|12|49283|10783|78|
Kressbronn am Bodensee|BW|33|47598|9597|78|
Gräfenhainichen|ST|373|51729|12456|78|
Falkenberg/Elster|BB|76|51586|13244|78|
Wachtendonk|NW|157|51409|6339|78|
Radeburg|SN|210|51215|13728|78|
Hohberg|BW|255|48323|7900|78|
Altrip|RP|286|49436|8495|78|
Bruchmühlbach-Miesau|RP|148|49383|7433|78|
Hermsdorf|TH|298|50897|11856|78|
Waldeck|HE|357|51206|9063|77|
Neunkirchen am Main|BY|24|49923|11648|77|n
Neuenbürg|BW|81|48845|8596|77|
Staufen|BW|358|47757|8211|77|n
Salach|BW|114|48692|9737|77|
Werneuchen|BB|22|52633|13734|77|
Calden|HE|150|51409|9402|77|
Herrieden|BY|12|49238|10504|77|
Hüfingen|BW|311|47925|8488|77|
Bad Berka|TH|364|50900|11282|77|
Nierstein|RP|204|49870|8336|77|
Wustermark|BB|126|52550|12950|77|
Fürstenzell|BY|263|48522|13318|77|
Meldorf|SH|161|54092|9069|77|
Rimpar|BY|380|49857|9957|77|
Friedrichstadt|ST|373|51888|12670|77|t
Weissach|BW|43|48847|8928|77|
Bordesholm|SH|168|54176|10032|77|
Molbergen|NI|49|52858|7926|77|
Wabern|HE|309|51100|9350|77|
Rottenburg an der Laaber|BY|181|48702|12027|77|
Grasberg|NI|260|53183|8983|76|
Wahn-Heide|NW|287|50859|7107|76|n
Trittau|SH|172|53617|10400|76|
Erndtebrück|NW|315|50989|8253|76|
Inden|NW|70|50843|6360|76|
Sohland an der Spree|SN|23|51041|14419|76|
Lugau/Erzgebirge|SN|86|50738|12749|76|
Hemmingen|BW|191|48867|9033|76|
Wörrstadt|RP|7|49849|8124|76|
Ilvesheim|BW|285|49474|8567|76|
Gerolstein|RP|356|50222|6660|76|
Stockstadt am Main|BY|13|49970|9072|76|
Heidberg|NI|38|52227|10531|76|n
Herscheid|NW|219|51179|7744|76|
Berchtesgaden|BY|25|47632|13002|76|
Langweid am Lech|BY|14|48491|10853|76|
Ehningen|BW|43|48659|8941|76|
Namborn|SL|322|49522|7141|76|
Bad Bergzabern|RP|334|49102|8001|76|
Detmerode|NI|376|52390|10745|76|n
Weißenthurm|RP|208|50417|7451|76|
Rodalben|RP|335|49239|7640|76|
Bad Blankenburg|TH|301|50682|11274|76|
Dittelbrunn|BY|312|50072|10220|76|
Neukirchen|HE|309|50869|9347|76|
Nordholz|NI|54|53784|8614|76|
Eiterfeld|HE|100|50767|9800|76|
Raisdorf|SH|167|54281|10249|76|
Reisbach|BY|64|48570|12628|76|
Groitzsch|SN|184|51155|12283|76|
Bous|SL|302|49277|6801|76|
Salzbergen|NI|79|52333|7350|76|
Grünheide|BB|249|52423|13813|75|n
Leck|SH|164|54767|8983|75|
Aldingen|BW|341|48100|8700|75|
Bunde|NI|183|53183|7267|75|
Nossen|SN|210|51058|13296|75|
Thalheim / Erzgebirge|SN|86|50701|12850|75|
Katlenburg-Lindau|NI|240|51683|10100|75|
Woltersdorf|BB|249|52456|13750|75|
Rodewisch|SN|353|50531|12413|75|
Weikersheim|BW|201|49479|9900|75|
Roßwein|SN|217|51066|13183|75|
Kremmen|BB|246|52762|13025|75|
Untergruppenbach|BW|131|49089|9275|75|
Gundelsheim|BW|131|49283|9160|75|
Hengersberg|BY|59|48773|13055|75|
Vohenstrauß|BY|233|49624|12338|75|
Heuchelheim|HE|107|50583|8633|75|
Forst|BW|149|49159|8581|75|
Bischofswiesen|BY|25|47631|12983|75|
Kuppenheim|BW|271|48828|8254|75|
Krailling|BY|324|48100|11400|75|
Bad Herrenalb|BW|45|48798|8436|75|
Neukirchen/Erzgebirge|SN|86|50780|12868|75|
Hardheim|BW|226|49612|9472|75|
Langenargen|BW|33|47599|9542|75|
Moringen|NI|240|51699|9871|75|
Bösel|NI|49|53000|7950|75|
Greifenstein|HE|178|50617|8300|75|
Waldsassen|BY|337|50002|12304|75|
Garbsen-Mitte|NI|276|52427|9604|75|n
Uetze|NI|276|52465|10205|75|
Ergoldsbach|BY|181|48693|12204|74|
Pleinfeld|BY|365|49105|10982|74|
Bönnigheim|BW|191|49040|9094|74|
Siegfriedviertel|NI|38|52288|10533|74|t
Stolzenau|NI|236|52517|9067|74|
Berg|BY|233|49814|12142|74|n
Kötzting|BY|47|49176|12855|74|
Neuried|BY|223|48093|11466|74|
Bad Endorf|BY|291|47909|12298|74|
Knittlingen|BW|81|49025|8756|74|
Ostseebad Kühlungsborn|MV|292|54150|11760|74|n
Schulzendorf|BB|56|52358|13598|74|
Nordheim|BW|131|49109|9128|74|
Dallgow-Döberitz|BB|126|52543|13058|74|
Heroldsberg|BY|85|49532|11156|74|
Kahla|TH|298|50806|11585|74|
Königsbronn|BW|130|48743|10112|74|
Lauchringen|BW|358|47627|8314|74|
Rauenberg|BW|285|49269|8703|74|
Teublitz|BY|310|49223|12087|74|
Großalmerode|HE|366|51259|9784|73|
Waldmünchen|BY|47|49378|12709|73|
Malchow|MV|209|53475|12422|73|
Abtsgmünd|BW|258|48895|10002|73|
Albbruck|BW|358|47591|8130|73|
Aldenhoven|NW|70|50900|6283|73|
Kreiensen|NI|240|51854|9965|73|
Postbauer-Heng|BY|229|49305|11357|73|
Holle|NI|137|52087|10160|73|
Immenhausen|HE|150|51428|9480|73|
Schierling|BY|275|48834|12140|73|
Baienfurt|BW|272|47829|9652|73|
Oebisfelde|ST|44|52434|10988|73|
Villmar|HE|188|50393|8193|73|
Ransbach-Baumbach|RP|369|50465|7728|73|
Neuhofen|RP|286|49428|8425|73|
Lemwerder|NI|368|53167|8617|73|
Ober-Saulheim|RP|7|49864|8135|73|n
Lützelbach|HE|58|49742|8767|73|n
Ortenburg|BY|263|48546|13222|73|
Annweiler am Trifels|RP|334|49206|7975|73|
Waldstetten|BW|258|48766|9821|73|
Großröhrsdorf|SN|23|51145|14019|73|
Bad Brückenau|BY|17|50308|9790|73|
Bad Rothenfelde|NI|256|52117|8167|72|
Faßberg|NI|46|52900|10167|72|
Reichertshofen|BY|265|48658|11466|72|
Erzhausen|HE|58|49955|8648|72|
Bomlitz|NI|128|52900|9650|72|
Neustadt an der Orla|TH|299|50736|11746|72|
Flintbek|SH|168|54250|10067|72|
Altomünster|BY|55|48388|11257|72|
Gersheim|SL|303|49150|7200|72|
Hinte|NI|15|53417|7183|72|
Kalefeld|NI|240|51800|10033|72|
Mitterteich|BY|337|49951|12242|72|
Adelsdorf|BY|102|49470|10685|72|n
Herdorf|RP|4|50777|7954|72|
Greding|BY|295|49047|11357|72|
Osterburg|ST|326|52787|11753|72|
Bindlach|BY|24|49982|11614|72|
Dannstadt-Schauernheim|RP|286|49440|8309|72|
Hartha|SN|217|51099|12974|72|
Müncheberg|BB|218|52507|14137|72|
Boxberg|BW|201|49480|9640|72|
Illingen|BW|81|48956|8925|72|
Bad Feilnbach|BY|291|47773|12010|72|
Kahl am Main|BY|13|50070|9006|71|
Niedergörsdorf|BB|336|51979|12985|71|
Großkrotzenburg|HE|199|50083|8983|71|
Scheßlitz|BY|21|49976|11033|71|
Oberstaufen|BY|243|47556|10022|71|
Enkenbach-Alsenborn|RP|148|49483|7900|71|
Karstädt|BB|270|53162|11742|71|
Alfdorf|BW|278|48844|9719|71|
Ankum|NI|256|52550|7883|71|
Buchforst|NW|177|50951|7006|71|t
Lichtentanne|SN|383|50692|12426|71|
Pfaffenhofen an der Roth|BY|227|48354|10162|71|
Oederan|SN|217|50861|13172|71|
Wagenfeld|NI|62|52550|8583|71|
Schelklingen|BW|2|48376|9733|71|
Birkenwerder|BB|246|52691|13278|71|
Schutterwald|BW|255|48450|7883|71|
Vohburg an der Donau|BY|265|48770|11618|71|
Borgfelde|HH|121|53555|10034|70|t
Ruhstorf|BY|296|48540|12683|70|n
Markneukirchen|SN|353|50311|12330|70|
Elzach|BW|78|48172|8070|70|
Cölbe|HE|207|50851|8781|70|
Zwingenberg|HE|26|49724|8611|70|
Wilhelmsruh|BE|27|52587|13369|70|t
Havelberg|ST|326|52831|12076|70|
Baiersdorf|BY|85|49658|11036|70|
Burkhardtsdorf|SN|86|50733|12917|70|
Bad Königshofen im Grabfeld|BY|290|50301|10469|70|
Jesteburg|NI|124|53310|9953|70|
Asbach|RP|235|50667|7417|70|
Sulzbach am Main|BY|215|49912|9153|70|
Allensbach|BW|159|47715|9072|70|
Auf der Horst|NI|276|52419|9602|70|t
Pfalzgrafenweiler|BW|97|48526|8566|70|
Obertraubling|BY|275|48967|12167|70|
Rednitzhembach|BY|295|49301|11080|70|
Seefeld|BY|324|48035|11214|70|
Saerbeck|NW|325|52174|7634|70|
Reilingen|BW|285|49298|8564|70|
Horn-Bad Meinberg|NW|190|51872|8945|70|
Alpirsbach|BW|97|48345|8402|70|
Lohne|NI|111|52498|7226|70|n
Teutschenthal|ST|300|51450|11800|69|
Burgkunstadt|BY|187|50141|11252|69|
Freyung|BY|98|48810|13548|69|
Böhlen|SN|184|51201|12386|69|
Heidesheim|RP|16|49582|8195|69|n
Jockgrim|RP|106|49093|8275|69|
Renchen|BW|255|48588|8013|69|
Bad Wimpfen|BW|131|49230|9156|69|
Leisnig|SN|217|51157|12928|69|
Friedland|MV|209|53670|13554|69|
Otterndorf|NI|54|53809|8901|69|
Nieheim|NW|143|51805|9113|69|
Volkmarsen|HE|357|51409|9118|69|
Bergkirchen|BY|55|48257|11365|69|
Neustadt-Glewe|MV|193|53378|11593|69|
Birkenfeld|RP|31|49652|7167|69|
Beerfelden|HE|248|49569|8974|69|
Diekholzen|NI|137|52096|9919|69|
Leuna|ST|300|51318|12016|69|
Blankenhain|TH|364|50860|11344|69|
Kiefersfelden|BY|291|47614|12191|69|
Bodenheim|RP|204|49935|8320|69|
Dettelbach|BY|156|49803|10165|68|
Maxdorf|RP|286|49488|8292|68|
Bernkastel-Kues|RP|28|49916|7077|68|
Bonndorf im Schwarzwald|BW|358|47819|8341|68|
Haslach|BW|255|48565|8057|68|n
Geiselhöring|BY|328|48825|12396|68|
Laufen|BY|25|47936|12929|68|
Glandorf|NI|256|52085|7999|68|
Breidenbach|HE|207|50887|8458|68|
Großkarolinenfeld|BY|291|47891|12081|68|
Jettingen-Scheppach|BY|117|48390|10438|68|
Ebermannstadt|BY|91|49782|11182|68|
Nachrodt-Wiblingwerde|NW|219|51317|7617|68|
Schwanau|BW|255|48367|7762|68|
Esens|NI|374|53649|7613|68|
Rochlitz|SN|217|51050|12798|68|
Nünchritz|SN|210|51300|13386|68|
Ostrach|BW|316|47950|9383|68|
Michelau in Oberfranken|BY|187|50162|11112|68|
Mainleus|BY|174|50100|11377|68|
Großbeeren|BB|336|52359|13310|68|
Sögel|NI|79|52850|7517|68|
Horstmar|NW|325|52081|7305|68|
Leipheim|BY|117|48450|10223|68|
Murg|BW|358|47555|8022|68|
Emlichheim|NI|111|52617|6850|68|
Maulbronn|BW|81|49000|8803|68|
Reichelsheim|HE|370|50356|8874|68|
Salzweg|BY|263|48617|13483|68|
Stegaurach|BY|21|49865|10844|68|
Höchstädt an der Donau|BY|63|48611|10568|67|
Oberlungwitz|SN|383|50782|12708|67|
Gammertingen|BW|316|48252|9224|67|
Grafenwöhr|BY|233|49717|11906|67|
Oppenheim|RP|204|49855|8360|67|
Zierenberg|HE|150|51370|9302|67|
Gerolzhofen|BY|312|49900|10348|67|
Bienenbüttel|NI|344|53142|10487|67|
Fürstenberg/Havel|BB|246|53184|13144|67|
Parsberg|BY|229|49161|11718|67|
Wüstenrot|BW|131|49081|9461|67|
Ruhla|TH|360|50893|10366|67|
Machern|SN|184|51367|12633|67|
Dinkelscherben|BY|14|48348|10589|67|
Mallersdorf-Pfaffenberg|BY|328|48766|12231|67|
Legden|NW|35|52033|7100|67|
Sinzing|BY|275|49000|12033|67|
Winterlingen|BW|381|48183|9117|67|
Burghaun|HE|100|50697|9724|67|
Eibenstock|SN|86|50494|12600|67|
Wallersdorf|BY|64|48738|12747|67|
Bad Füssing|BY|263|48351|13312|67|
Reppenstedt|NI|197|53250|10350|66|
Stadtroda|TH|298|50857|11727|66|
Lastrup|NI|49|52795|7867|66|
Durach|BY|243|47694|10344|66|
Wutöschingen|BW|358|47660|8368|66|
Rheurdt|NW|157|51467|6467|66|
Edenkoben|RP|334|49284|8127|66|
Knetzgau|BY|127|49983|10550|66|
Schwarzheide|BB|247|51477|13856|66|
Bernau am Chiemsee|BY|291|47812|12376|66|
Tuntenhausen|BY|291|47935|12015|66|
Gangkofen|BY|296|48437|12564|66|
Trochtelfingen|BW|280|48308|9245|66|
Sinn|HE|178|50650|8333|66|
Türkheim|BY|348|48064|10642|66|
Wusterhausen (Dosse)|BB|261|52891|12460|66|
Ensdorf|SL|302|49300|6783|66|
Dietenheim|BW|2|48211|10072|66|
Biebesheim am Rhein|HE|113|49781|8467|66|
Eichendorf|BY|64|48633|12856|66|
Deizisau|BW|88|48712|9386|66|
Klein Schwülper|NI|108|52342|10429|66|n
Braunsbedra|ST|300|51286|11890|65|
Butjadingen|NI|368|53547|8335|65|
Polch|RP|208|50300|7313|65|
Georgensgmünd|BY|295|49190|11017|65|
Birstein|HE|199|50350|9300|65|
Oberthal|SL|322|49513|7084|65|
Sandersdorf|ST|11|51628|12265|65|
Großschönau|SN|115|50900|14683|65|
Arnstorf|BY|296|48558|12817|65|
Spangenberg|HE|309|51116|9663|65|
Willingen (Upland)|HE|357|51294|8609|65|
Vilseck|BY|9|49615|11803|65|
Flein|BW|131|49103|9211|65|
Holdorf|NI|349|52583|8117|65|
Lemsahl-Mellingstedt|HH|121|53690|10096|65|n
Gau-Algesheim|RP|204|49957|8016|65|
Gransee|BB|246|53007|13158|65|
Uffenheim|BY|232|49544|10233|65|
Adelebsen|NI|116|51583|9755|65|
Leegebruch|BB|246|52723|13193|65|
Blankenburg|BE|27|52593|13455|65|t
Loßburg|BW|97|48400|8450|65|
Schweich|RP|340|49822|6753|65|
Aschheim|BY|223|48171|11717|65|
Obernbeck|NW|133|52202|8704|65|t
Mehrhoog|NW|367|51738|6512|65|n
Eberdingen|BW|191|48879|8965|65|
Weiler-Simmerberg|BY|189|47583|9914|65|
Ketzin|BB|126|52478|12845|65|
Gochsheim|BY|312|50017|10283|64|
Bammental|BW|285|49356|8779|64|
Metelen|NW|325|52144|7213|64|
Heinersdorf|BE|27|52572|13438|64|t
Neulußheim|BW|285|49298|8518|64|
Velden|BY|181|48366|12256|64|
Altentreptow|MV|209|53694|13265|64|
Neuhaus am Rennweg|TH|319|50510|11138|64|
Nattheim|BW|130|48700|10242|64|
Müggelheim|BE|27|52411|13664|64|t
Geithain|SN|184|51055|12697|64|
Bleicherode|TH|237|51440|10572|64|n
Leinburg|BY|242|49452|11310|64|
Ottersweier|BW|271|48670|8113|64|
Mutlangen|BW|258|48826|9797|64|
Wathlingen|NI|46|52537|10151|64|
Grafenau|BW|43|48714|8912|64|
Obergünzburg|BY|259|47845|10418|64|
Ellrich|TH|237|51587|10663|64|
Ruhpolding|BY|338|47767|12650|64|
Schliersee|BY|214|47736|11859|64|
Untermeitingen|BY|14|48161|10807|64|
Ladbergen|NW|325|52133|7750|64|
Burgebrach|BY|21|49828|10743|64|
Rosenfeld|BW|381|48286|8724|64|
Schwarzenfeld|BY|310|49388|12135|63|
Nortorf|SH|168|54167|9854|63|
Stöckheim|NI|304|52210|10522|63|t
Wiernsheim|BW|81|48883|8850|63|
Mücheln (Geiseltal)|ST|300|51297|11808|63|
Altenkirchen|RP|4|50686|7642|63|
Zusmarshausen|BY|14|48400|10599|63|
Essingen|BW|258|48809|10028|63|
Fockbek|SH|168|54300|9600|63|
Ebersdorf|BY|50|50329|11153|63|
Schönkirchen|SH|167|54333|10233|63|
Hofbieber|HE|100|50586|9835|63|
Osterburken|BW|226|49430|9422|63|
Geisenhausen|BY|181|48476|12258|63|
Neuffen|BW|88|48555|9376|63|
Zellingen|BY|200|49897|9818|63|
Mudersbach|RP|4|50825|7944|63|
Lübz|MV|193|53463|12029|63|
Gersfeld|HE|100|50451|9914|63|
Beelen|NW|359|51929|8111|63|
Drebkau|BB|321|51654|14223|63|
Thannhausen|BY|117|48283|10469|63|
Ilsenburg|ST|125|51867|10678|63|
Laer|NW|325|52056|7358|63|
Grassau|BY|338|47781|12454|63|
Kropp|SH|169|54417|9517|63|
Schöffengrund|HE|178|50494|8472|63|
Weiskirchen|SL|212|49550|6817|63|
Pöttmes|BY|1|48584|11088|63|
Eggolsheim|BY|91|49770|11057|63|
Schwendi|BW|29|48174|9975|63|
Neckartenzlingen|BW|88|48590|9235|63|
Wilthen|SN|23|51098|14393|63|
Gettorf|SH|168|54400|9983|62|
Vöhl|HE|357|51206|8945|62|
Klingenberg am Main|BY|215|49785|9180|62|
Untergriesbach|BY|263|48574|13667|62|
Waging am See|BY|338|47934|12734|62|
Strasburg|MV|354|53510|13745|62|
Bispingen|NI|128|53083|9998|62|
Speichersdorf|BY|24|49871|11781|62|
Stolpen|SN|332|51049|14079|62|
Isenbüttel|NI|108|52433|10583|62|
Cappeln (Oldenburg)|NI|49|52811|8115|62|
Artern|TH|176|51364|11292|62|
Grabow|MV|193|53280|11565|62|
Bestensee|BB|56|52240|13637|62|
Schlangenbad|HE|288|50093|8103|62|
Wittichenau|SN|23|51385|14244|62|
Neugersdorf|SN|115|50977|14609|62|
Hirschau|BY|9|49544|11946|62|
Rodenberg|NI|306|52312|9356|62|
Mellrichstadt|BY|290|50428|10303|62|
Wassertrüdingen|BY|12|49043|10599|62|
Muggensturm|BW|271|48867|8283|62|
Neuenstein|BW|141|49205|9580|62|
Grebenstein|HE|150|51446|9412|62|
Windsbach|BY|12|49248|10826|62|
Neumarkt-Sankt Veit|BY|221|48360|12507|62|
Hohenlockstedt|SH|171|53967|9617|62|
Saarburg|RP|340|49606|6544|62|
Haag in Oberbayern|BY|221|48162|12179|62|
Pleidelsheim|BW|191|48959|9203|62|
Roßleben|TH|176|51299|11434|62|
Königsfeld im Schwarzwald|BW|311|48138|8420|62|
Treffurt|TH|360|51137|10234|62|
Zell im Wiesental|BW|194|47706|7852|62|
Bruchhausen-Vilsen|NI|62|52829|8991|62|
Röhrmoos|BY|55|48330|11447|61|
Güglingen|BW|131|49066|9002|61|
Emskirchen|BY|232|49553|10713|61|
Pilsting|BY|64|48701|12651|61|
Veitsbronn|BY|102|49512|10888|61|
Ampfing|BY|221|48254|12415|61|
Bodenwerder|NI|142|51972|9519|61|
Großschirma|SN|217|50966|13286|61|
Bad Lobenstein|TH|299|50452|11639|61|n
Dietfurt an der Altmühl|BY|229|49036|11586|61|
Klipphausen|SN|210|51068|13514|61|
Dornhan|BW|297|48350|8509|61|
Möckern|ST|147|52141|11952|61|
Neustadt an der Waldnaab|BY|233|49733|12178|61|
Handewitt|SH|169|54767|9333|61|
Kitzscher|SN|184|51164|12553|61|
Gerbrunn|BY|380|49775|9994|61|
Bräunlingen|BW|311|47930|8448|61|
Laudenbach|BW|285|49613|8654|61|
Dohna|SN|332|50956|13858|61|
Sottrum|NI|294|53117|9233|61|
Deißlingen|BW|297|48112|8607|61|
Waldbrunn (Westerwald)|HE|188|50519|8108|61|
Dötlingen|NI|252|52933|8383|61|
Weisendorf|BY|85|49623|10825|61|
Jahnsdorf/Erzgebirge|SN|86|50745|12854|61|
Leun|HE|178|50551|8358|61|
Mengerskirchen|HE|188|50564|8156|61|
Wolfschlugen|BW|88|48650|9283|61|
Lambsheim|RP|286|49514|8288|61|
Beilstein|BW|131|49041|9314|61|
Litzendorf|BY|21|49914|11010|61|
Offenbach an der Queich|RP|334|49196|8198|60|
Steinenbronn|BW|43|48667|9117|60|
Gmund am Tegernsee|BY|214|47751|11738|60|
Tittmoning|BY|338|48062|12768|60|
Schrozberg|BW|314|49345|9979|60|
Stadtoldendorf|NI|142|51882|9626|60|
Emmering|BY|101|48183|11283|60|
Arzberg|BY|378|50058|12187|60|
Wermsdorf|SN|238|51283|12950|60|
Murr|BW|191|48962|9259|60|
Zimmern ob Rottweil|BW|297|48167|8594|60|
Ilshofen|BW|314|49170|9918|60|
Neuhaus|TH|144|50683|10933|60|n
Barnstorf|NI|62|52710|8503|60|
Geisingen|BW|341|47925|8650|60|
Klausdorf|SH|167|54309|10214|60|
Tangerhütte|ST|326|52435|11807|60|
Hänigsen|NI|46|52484|10091|60|n
Dunningen|BW|297|48212|8506|60|
Gadebusch|MV|239|53701|11117|60|
Bardowick|NI|197|53294|10388|60|
Bietigheim|BW|271|48909|8252|60|
Dierdorf|RP|235|50546|7653|60|
Duvenstedt|HH|121|53708|10104|60|n
Traben-Trarbach|RP|28|49951|7116|60|
Zeil am Main|BY|127|50010|10595|60|
Rohrbach|BY|265|48617|11567|60|
Linz am Rhein|RP|235|50569|7284|60|
Ispringen|BW|81|48917|8667|60|
Niedereschach|BW|311|48133|8533|60|
Burg auf Fehmarn|SH|165|54433|11200|60|t
Lommatzsch|SN|210|51195|13309|59|
Wolfach|BW|255|48293|8216|59|
Nabburg|BY|310|49454|12180|59|
Gommern|ST|147|52074|11823|59|
Sauerlach|BY|223|47972|11654|59|
Seelow|BB|218|52534|14381|59|
Ober-Mörlen|HE|370|50374|8691|59|
Petershausen|BY|55|48410|11471|59|
Schöppenstedt|NI|375|52143|10774|59|
Schönenberg-Kübelberg|RP|175|49407|7372|59|
Echzell|HE|370|50389|8886|59|
Geislingen|BW|381|48288|8812|59|
Hutthurm|BY|263|48673|13472|59|
Norderney|NI|15|53708|7158|59|
Olbersdorf|SN|115|50873|14770|59|
Glücksburg|SH|169|54835|9548|59|
Immenstaad am Bodensee|BW|33|47667|9367|59|
Immendingen|BW|341|47933|8733|59|
Zschorlau|SN|86|50567|12650|59|
Konradshöhe|BE|27|52585|13228|59|t
Tangstedt|SH|172|53733|10083|59|
Einhausen|HE|26|49677|8548|59|
Bodelshausen|BW|342|48389|8977|59|
Dahme/Mark|BB|336|51870|13427|59|
Ludweiler-Warndt|SL|277|49221|6812|59|n
Oedheim|BW|131|49240|9253|59|
Oberkotzau|BY|140|50262|11935|59|
Ingelfingen|BW|141|49300|9653|59|
Schwabhausen|BY|55|48402|11357|59|
Petritor - Nord|NI|38|52277|10502|59|t
Billigheim|BW|226|49349|9254|58|
Barleben|ST|44|52202|11618|58|
Satow-Oberhagen|MV|292|53995|11885|58|n
Thum|SN|86|50671|12951|58|
Alt-Sanitz|MV|354|53814|13588|58|n
Westhausen|BW|258|48883|10183|58|
Plau am See|MV|193|53458|12262|58|
Helsa|HE|150|51260|9689|58|
Mittelschöntal|BW|278|48946|9395|58|n
Bernsdorf|SN|23|51374|14069|58|
Westerburg|RP|369|50559|7975|58|
Eisfeld|TH|136|50426|10907|58|
Külsheim|BW|201|49669|9524|58|
Broitzem|NI|38|52235|10477|58|n
Eichwalde|BB|56|52367|13617|58|
Zeitlarn|BY|275|49078|12112|58|
Hage|NI|15|53603|7285|58|
Schlüsselfeld|BY|21|49756|10619|58|
Schleusingen|TH|136|50511|10757|58|
Fraureuth|SN|383|50700|12350|58|
Rothenburg/Oberlausitz|SN|115|51334|14969|58|
Schallstadt|BW|39|47959|7758|58|
Zeithain|SN|210|51334|13338|58|
Appen|SH|166|53658|9746|58|
Bad Marienberg|RP|369|50650|7950|58|
Eppertshausen|HE|58|49951|8854|58|
Pyrbaum|BY|229|49296|11287|58|
Ihringen|BW|39|48043|7648|58|
Wernberg-Köblitz|BY|310|49539|12161|58|
Kölleda|TH|333|51187|11245|58|
Wilhelmitor - Nord|NI|38|52259|10498|58|t
Haiterbach|BW|45|48521|8644|58|
Bischberg|BY|21|49911|10832|58|
Wegscheid|BY|263|48601|13787|58|
Kleinwallstadt|BY|215|49875|9169|58|
Lütjenburg|SH|167|54292|10589|58|
Adorf|SN|353|50320|12260|58|
Sylt-Ost|SH|164|54861|8411|58|
Lachendorf|NI|46|52617|10250|58|
Plaidt|RP|208|50393|7392|57|
Altbach|BW|88|48723|9381|57|
Kuchen|BW|114|48636|9800|57|
Kappelrodeck|BW|255|48592|8117|57|
Waldems|HE|288|50250|8333|57|
Lohra|HE|207|50733|8633|57|
Böhmenkirch|BW|114|48683|9933|57|
Bad Hönningen|RP|235|50517|7312|57|
Callenberg|SN|383|50850|12633|57|
Waibstadt|BW|285|49295|8918|57|
Ovelgönne|NI|368|53342|8422|57|
Sickte|NI|375|52218|10642|57|
Lathen|NI|79|52867|7317|57|
Buttenwiesen|BY|63|48600|10717|57|
Trendelburg|HE|150|51574|9421|57|
Hausach|BW|255|48284|8176|57|
Putzbrunn|BY|223|48076|11716|57|
Rockenhausen|RP|66|49630|7821|57|
Stockstadt am Rhein|HE|113|49809|8473|57|
Heitersheim|BW|39|47875|7657|57|
Grasbrunn|BY|223|48079|11744|57|
Kupferzell|BW|141|49228|9690|57|
Pöcking|BY|324|47967|11300|57|
Bondorf|BW|43|48521|8837|57|
Sinnersdorf|NW|281|51024|6818|57|n
Ebensfeld|BY|187|50066|10958|57|
Allendorf|HE|357|51030|8672|57|n
Mockrehna|SN|238|51508|12814|57|
Markt Erlbach|BY|232|49494|10653|57|
Tarp|SH|169|54667|9400|57|
Hermeskeil|RP|340|49655|6944|57|
Dietenhofen|BY|12|49400|10690|57|
Dudenhofen|RP|286|49319|8389|57|
Tacherting|BY|338|48078|12570|57|
Battenberg (Eder)|HE|357|51014|8646|57|
Niedenstein|HE|309|51233|9310|57|
Igersheim|BW|201|49494|9817|57|
Walluf|HE|288|50040|8156|56|
Mengkofen|BY|64|48719|12440|56|
Harburg|BY|65|48787|10689|56|
Neuenkirchen|NI|128|53033|9706|56|
Hachenburg|RP|369|50660|7823|56|
Riedenburg|BY|153|48964|11689|56|
Vogtsburg im Kaiserstuhl|BW|39|48097|7642|56|
Mainhardt|BW|314|49076|9556|56|
Bakum|NI|349|52741|8196|56|
Hüttlingen|BW|258|48893|10101|56|
Wemding|BY|65|48875|10724|56|
Königsee|TH|301|50661|11098|56|
Windischeschenbach|BY|233|49801|12157|56|
Sontheim an der Brenz|BW|130|48552|10291|56|
Brannenburg|BY|291|47740|12092|56|
Erdweg|BY|55|48332|11303|56|
Hansaviertel|BE|27|52518|13342|56|t
Saal an der Donau|BY|153|48901|11932|56|
Blaichach|BY|243|47542|10258|56|
Tharandt|SN|332|50985|13580|56|
Deggingen|BW|114|48597|9719|56|
Müden (Aller)|NI|108|52528|10360|56|
Münzenberg|HE|370|50454|8774|56|
Eltmann|BY|127|49972|10667|56|
Altenkunstadt|BY|187|50125|11250|56|
Großpösna|SN|184|51267|12500|56|
Kolitzheim|BY|312|49917|10233|56|
Cunewalde|SN|23|51100|14517|56|
Sasbach|BW|255|48640|8094|55|
Eggesin|MV|354|53680|14080|55|
Bernhardswald|BY|275|49091|12247|55|
Kirchardt|BW|131|49205|8992|55|
Leutershausen|BY|12|49299|10412|55|
Kronau|BW|149|49222|8631|55|
Baltmannsweiler|BW|88|48742|9449|55|
Beratzhausen|BY|275|49095|11810|55|
Eutingen an der Enz|BW|81|48912|8749|55|n
Tiefenbronn|BW|81|48824|8801|55|
Feldkirchen|BY|223|48148|11731|55|
Johanngeorgenstadt|SN|86|50432|12711|55|
Dettingen unter Teck|BW|88|48617|9450|55|
Neukirch/Lausitz|SN|23|51097|14308|55|
Pfreimd|BY|310|49491|12181|55|
Naumburg|HE|150|51248|9166|55|
Rechberghausen|BW|114|48731|9644|55|
Horneburg|NI|323|53507|9576|55|
Bad Schlema|SN|86|50603|12673|55|n
Neubulach|BW|45|48661|8696|55|
Adelsheim|BW|226|49402|9392|55|
Bad Birnbach|BY|296|48445|13091|55|
Heiningen|BW|114|48662|9650|55|
Ostseebad Binz|MV|355|54400|13610|55|n
Meersburg|BW|33|47694|9271|55|
Niederaula|HE|135|50800|9600|55|
Bad Kösen|ST|42|51134|11722|55|
Röbel/Müritz|MV|209|53376|12604|55|
Ertingen|BW|29|48100|9467|55|
Rohrbach|BY|221|48289|12556|55|n
Biesenthal|BB|22|52766|13644|55|
Pottenstein|BY|24|49771|11408|55|
Ellerau|SH|170|53750|9917|55|
Niederstetten|BW|201|49400|9919|54|
Hagenbach|RP|106|49017|8250|54|
Friedrichroda|TH|110|50858|10565|54|
Geltendorf|BY|180|48117|11032|54|
Pentling|BY|275|48983|12059|54|
Abenberg|BY|295|49243|10964|54|
Ronneburg|TH|112|50863|12187|54|
Benningen am Neckar|BW|191|48947|9242|54|
Forbach|BW|271|48683|8350|54|
Neuhausen|BW|81|48793|8776|54|
Hambergen|NI|260|53308|8825|54|
Ebstorf|NI|344|53028|10418|54|
Fischbachau|BY|214|47720|11951|54|
Prüm|RP|75|50208|6420|54|
Stetten am kalten Markt|BW|316|48124|9078|54|
Lachen-Speyerdorf|RP|334|49330|8200|54|n
Sulzbach an der Murr|BW|278|49003|9500|54|
Waakirchen|BY|214|47772|11673|54|
Sittensen|NI|294|53276|9504|54|
Rohrdorf|BY|291|47797|12170|54|
Lindenfels|HE|26|49684|8782|54|
Gronau (Leine)|NI|137|52085|9777|54|
Bodenkirchen|BY|181|48383|12383|54|
Büchen|SH|163|53480|10618|54|
Thalmässing|BY|295|49088|11222|54|
Brensbach|HE|248|49774|8884|54|
Oberboihingen|BW|88|48650|9367|54|
Guxhagen|HE|309|51200|9483|54|
Lingenfeld|RP|106|49254|8339|54|
Pommelsbrunn|BY|242|49504|11511|54|
Au in der Hallertau|BY|96|48558|11741|54|
Waldmohr|RP|175|49383|7333|54|
Triftern|BY|296|48395|13006|54|
Oerlenbach|BY|17|50150|10133|54|
Aschau im Chiemgau|BY|291|47777|12323|54|
Meckesheim|BW|285|49322|8819|54|
Grünau|BE|27|52416|13580|54|t
Kirchentellinsfurt|BW|342|48533|9147|54|
Klötze|ST|5|52627|11164|53|
Wanzleben|ST|44|52061|11441|53|
Amöneburg|HE|207|50796|8923|53|
Dettenhausen|BW|342|48608|9100|53|
Willingshausen|HE|309|50850|9200|53|
Waldsee|RP|286|49395|8440|53|
Glashütten|HE|139|50217|8400|53|
Wiesenburg|BB|269|52115|12455|53|
Velburg|BY|229|49232|11672|53|
Worbis|TH|73|51420|10363|53|
Steyerberg|NI|236|52570|9024|53|
Kirchdorf am Inn|BY|296|48248|12984|53|
Erbendorf|BY|337|49840|12046|53|
Ehrenfriedersdorf|SN|86|50649|12970|53|
Laufach|BY|13|50017|9300|53|
Löchgau|BW|191|49004|9106|53|
Blaufelden|BW|314|49298|9974|53|
Schwaan|MV|292|53940|12107|53|
Sonnefeld|BY|50|50217|11133|53|
Oberammergau|BY|103|47598|11067|53|
Babenhausen|BY|348|48145|10253|53|
Könnern|ST|305|51671|11771|53|
Bickenbach|HE|58|49759|8618|53|
Süsel|SH|165|54081|10702|53|
Jöhlingen|BW|149|49032|8574|53|n
Oettingen in Bayern|BY|65|48953|10605|53|
Hemhofen|BY|85|49683|10933|53|
Kemnath|BY|337|49870|11891|53|
Dasing|BY|1|48385|11047|53|
Schönau am Königssee|BY|25|47600|12987|53|
Laboe|SH|167|54400|10217|53|
Riedering|BY|291|47839|12208|53|
Schönheide|SN|86|50505|12522|53|
Hambrücken|BW|149|49190|8541|53|
Obrigheim|BW|226|49352|9091|52|
Stühlingen|BW|358|47746|8448|52|
Boll|BW|114|48644|9613|52|
Alheim|HE|135|51033|9667|52|
Altlußheim|BW|285|49302|8499|52|
Dußlingen|BW|342|48454|9056|52|
Stockheim|BY|173|50306|11282|52|
Kastellaun|RP|282|50069|7442|52|
Breitungen|TH|307|50764|10327|52|
Schäftlarn|BY|223|47990|11456|52|
Seelbach|BW|255|48310|7941|52|
Triberg|BW|311|48132|8233|52|
Ühlingen-Birkendorf|BW|358|47717|8317|52|
Stadtilm|TH|144|50776|11083|52|
Piding|BY|25|47767|12917|52|
Hahnbach|BY|9|49534|11803|52|
Büchenbach|BY|295|49268|11059|52|
Dietramszell|BY|19|47849|11595|52|
Schladen|NI|375|52022|10540|52|
Nufringen|BW|43|48622|8890|52|
Grävenwiesbach|HE|139|50390|8457|52|
Bötzingen|BW|39|48076|7725|52|
Rabenau|HE|107|50678|8864|52|
Heimsheim|BW|81|48807|8867|52|
Rottendorf|BY|380|49792|10026|52|
Westerrönfeld|SH|168|54283|9650|52|
Isen|BY|82|48212|12057|52|
Niederwiesa|SN|217|50867|13017|52|
Spalt|BY|295|49176|10924|52|
Cochem|RP|51|50145|7164|52|
Otterberg|RP|148|49503|7770|52|
Driedorf|HE|178|50633|8183|52|
Osterrönfeld|SH|168|54290|9699|52|
Bennewitz|SN|184|51361|12714|52|
Dahlen|SN|238|51365|12999|52|
Esterwegen|NI|79|52993|7633|52|
Schliengen|BW|194|47757|7576|52|
Umkirch|BW|39|48033|7767|52|
Grebenhain|HE|352|50489|9338|52|
Ochtendung|RP|208|50350|7383|52|
Hollfeld|BY|24|49938|11292|52|
Augustusburg|SN|217|50812|13102|52|
Wirges|RP|369|50472|7798|52|
Hofheim in Unterfranken|BY|127|50137|10523|51|
Münstertal/Schwarzwald|BW|39|47855|7784|51|n
Sersheim|BW|191|48967|9017|51|
Herbstein|HE|352|50561|9346|51|
Kirchheim am Neckar|BW|191|49045|9142|51|
Rangendingen|BW|381|48382|8889|51|
Borkum|NI|183|53581|6692|51|
Horst (Holstein)|SH|171|53812|9623|51|
Weitramsdorf|BY|50|50256|10880|51|
Bischofsheim an der Rhön|BY|290|50402|10008|51|
Sankt Johann|BW|280|48454|9344|51|
Peitz|BB|321|51858|14411|51|
Satteldorf|BW|314|49170|10080|51|
Colditz|SN|184|51128|12803|51|
Hitzacker|NI|196|53152|11044|51|
Weßling|BY|324|48074|11248|51|
Affing|BY|1|48467|10983|51|
Jestetten|BW|358|47650|8567|51|
Uelsen|NI|111|52500|6883|51|
Altenberg|SN|332|50766|13753|51|
Moosinning|BY|82|48277|11844|51|
Rot am See|BW|314|49250|10017|51|
Braunlage|NI|109|51726|10611|51|
Langquaid|BY|153|48823|12051|51|
Schwarmstedt|NI|128|52678|9618|51|
Munderkingen|BW|2|48236|9644|51|
Elsterberg|SN|353|50608|12168|51|
Oberthulba|BY|17|50199|9959|51|
Freren|NI|79|52487|7543|51|
Belgern|SN|238|51483|13124|51|
Bredstedt|SH|164|54619|8964|51|
Reichenau|BW|159|47689|9064|51|
Weitnau|BY|243|47642|10127|51|
Lunzenau|SN|217|50963|12756|51|
Kusel|RP|175|49538|7405|51|
Großheubach|BY|215|49728|9223|51|
Geringswalde|SN|217|51077|12907|51|
Hebertshausen|BY|55|48290|11465|51|
Schöllnach|BY|59|48754|13178|51|
Petersaurach|BY|12|49300|10750|51|
Rotthalmünster|BY|263|48358|13202|51|
Trappenkamp|SH|170|54040|10215|51|
Lenzkirch|BW|39|47868|8202|51|
Waldfischbach-Burgalben|RP|335|49283|7667|51|
Rottach-Egern|BY|214|47690|11771|51|
Forchtenberg|BW|141|49289|9560|51|
Wilhermsdorf|BY|102|49483|10716|51|
Eibau|SN|115|50983|14662|51|
Neudenau|BW|131|49292|9270|51|
Oberding|BY|82|48317|11850|51|
Waldbüttelbrunn|BY|380|49788|9847|50|
Mudau|BW|226|49534|9204|50|
Gschwend|BW|258|48933|9744|50|
Hohenwestedt|SH|168|54089|9654|50|
Wannweil|BW|280|48517|9150|50|
Lensahn|SH|165|54216|10883|50|
Ebersbach|SN|210|51233|13650|50|
Todtnau|BW|194|47829|7944|50|
Bruckberg|BY|181|48522|11994|50|
Eckersdorf|BY|24|50029|11396|50|
Mömlingen|BY|215|49860|9083|50|
Ahlerstedt|NI|323|53400|9450|50|
Egling|BY|19|47923|11505|50|
Heroldsbach|BY|91|49693|10999|50|
Nackenheim|RP|204|49915|8339|50|
Steinbach-Hallenberg|TH|307|50696|10565|50|
Nandlstadt|BY|96|48536|11807|50|
Hartenstein|SN|383|50662|12670|50|
Ranstadt|HE|370|50357|8984|50|
Wittenburg|MV|193|53506|11080|50|
Kippenheim|BW|255|48296|7825|50|
Niederfischbach|RP|4|50850|7867|50|
Seubersdorf in der Oberpfalz|BY|229|49162|11627|50|
Contwig|RP|335|49250|7433|50|
Lauter/Sachsen|SN|86|50563|12735|50|
Lichtenau|BW|271|48726|8005|50|
Oberviechtach|BY|310|49458|12417|50|
Waldkappel|HE|366|51145|9877|50|
Krauchenwies|BW|316|48016|9248|50|
Mittenaar|HE|178|50700|8383|50|
Bad Lauchstädt|ST|300|51386|11870|50|
Lamme|NI|264|52269|10441|50|n
Zapfendorf|BY|21|50018|10932|50|
Nassau|RP|284|50314|7800|50|
Rennertshofen|BY|228|48759|11045|50|
Karlshuld|BY|228|48682|11285|50|
Heideck|BY|295|49134|11127|50|
Tönning|SH|164|54319|8942|50|
Breitscheid|HE|178|50685|8191|50|
Gemmingen|BW|131|49156|8982|49|
Leidersbach|BY|215|49901|9222|49|
Dahn|RP|335|49151|7778|49|
Freinsheim|RP|16|49506|8212|49|
Calberlah|NI|108|52421|10623|49|
Reichertshausen|BY|19|47899|11558|49|n
Nienstädt|NI|306|52292|9164|49|
Aglasterhausen|BW|226|49357|8987|49|
Wörth am Main|BY|215|49797|9154|49|
Iffezheim|BW|271|48822|8143|49|
Hilders|HE|100|50572|10003|49|
Letschin|BB|218|52644|14360|49|
Oppenau|BW|255|48473|8160|49|
Bernried|BY|59|48917|12883|49|
Bergrheinfeld|BY|312|50010|10181|49|
Crivitz|MV|193|53573|11652|49|
Molfsee|SH|168|54267|10067|49|
Kutenholz|NI|323|53482|9321|49|
Monheim|BY|65|48844|10858|49|
Unkel|RP|235|50596|7219|49|
Dörpen|NI|79|52965|7323|49|
Lehndorf|NI|38|52276|10479|49|t
Wesendorf|NI|108|52600|10533|49|
Niederstotzingen|BW|130|48541|10235|49|
Schönau|BW|285|49437|8809|49|
Winhöring|BY|6|48267|12650|49|
Allmersbach im Tal|BW|278|48907|9468|49|
Estenfeld|BY|380|49829|10006|49|
Büsum|SH|161|54134|8858|49|
Wilhelmsdorf|BW|272|47866|9426|49|
Wackersdorf|BY|310|49317|12183|49|
Übersee|BY|338|47817|12483|48|
Haßmersheim|BW|226|49300|9150|48|
Uchte|NI|236|52500|8909|48|
Emmelshausen|RP|282|50155|7552|48|
Krautheim|BW|141|49388|9636|48|
Marlow|MV|355|54154|12573|48|
Stadtkern|NI|38|52262|10521|48|t
Mügeln|SN|238|51236|13046|48|
Dingelstädt|TH|73|51315|10317|48|
Seifhennersdorf|SN|115|50935|14602|48|
Hochspeyer|RP|148|49442|7895|48|
Espenau|HE|150|51397|9470|48|
Gefrees|BY|24|50095|11738|48|
Kappel-Grafenhausen|BW|255|48284|7766|48|
Schweitenkirchen|BY|265|48503|11604|48|
Röthlein|BY|312|49983|10217|48|
Creußen|BY|24|49845|11627|48|
Gelenau/Erzgebirge|SN|86|50712|12967|48|
Eppendorf|SN|217|50800|13233|48|
Sternberg|MV|193|53712|11827|48|
Baar-Ebenhausen|BY|265|48671|11470|48|
Herbertingen|BW|316|48067|9433|48|
Erlenbach|BW|131|49172|9268|48|
Herrmannshöhe|NI|38|52250|10500|48|t
Winnweiler|RP|66|49567|7850|48|
Erdmannhausen|BW|191|48943|9296|48|
Weismain|BY|187|50085|11240|48|
Lengefeld|SN|86|50719|13193|48|
Altshausen|BW|272|47933|9533|48|
Hosenfeld|HE|100|50505|9480|48|
Dürrröhrsdorf-Dittersbach|SN|332|51034|13997|48|
Creglingen|BW|201|49469|10031|48|
Frensdorf|BY|21|49817|10867|48|
Ötisheim|BW|81|48967|8800|48|
Himmelpforten|NI|323|53614|9305|48|
Maßbach|BY|17|50183|10275|48|
Lübars|BE|27|52616|13354|48|t
Königsbrück|SN|23|51264|13905|48|
Kumhausen|BY|181|48509|12156|48|
Pliening|BY|72|48196|11801|48|
Obersontheim|BW|314|49057|9899|48|
Schenklengsfeld|HE|135|50817|9850|48|
Schmiedeberg|SN|332|50836|13676|48|
Heeslingen|NI|294|53317|9333|48|
Putbus|MV|355|54355|13476|48|
Dornum|NI|15|53646|7430|47|
Großdubrau|SN|23|51254|14459|47|
Niedernberg|BY|215|49912|9137|47|
Altenstadt|BY|227|48160|10114|47|
Rauschenberg|HE|207|50883|8919|47|
Burg Stargard|MV|209|53496|13311|47|
Suderburg|NI|344|52896|10451|47|
Barbing|BY|275|49000|12200|47|
Hammersbach|HE|199|50217|8983|47|
Pfeffenhausen|BY|181|48665|11966|47|
Scheinfeld|BY|232|49669|10466|47|
Warthausen|BW|29|48129|9798|47|
Lüdersdorf|MV|239|53868|11749|47|n
Weinbach|HE|188|50438|8291|47|
Lonsee|BW|2|48543|9920|47|
Pegau|SN|184|51167|12251|47|
Wiesentheid|BY|156|49794|10345|47|
Mühlberg (Elbe)|BB|76|51434|13222|47|
Neunkirchen am Sand|BY|242|49525|11320|47|
Selbitz|BY|140|50317|11750|47|
Talheim|BW|131|49083|9193|47|
Oberaudorf|BY|291|47648|12172|47|
Großaitingen|BY|14|48228|10780|47|
Ebhausen|BW|45|48583|8683|47|
Frammersbach|BY|200|50065|9469|47|
Rabenau|SN|332|50965|13643|47|
Allershausen|BY|96|48433|11600|47|
Fischach|BY|14|48290|10656|47|
Hartmannsdorf|SN|217|50886|12799|47|
Bergen|BY|338|47808|12590|47|
Steinach|TH|319|50431|11159|47|
Thedinghausen|NI|350|52967|9017|47|
Bad Berneck im Fichtelgebirge|BY|24|50046|11672|47|
Helbra|ST|206|51550|11500|47|
Schwarzer Berg|NI|38|52290|10512|47|t
Gablingen|BY|14|48450|10817|47|
Crottendorf|SN|86|50517|12950|47|
Moosthenning|BY|64|48677|12497|47|
Tann|HE|100|50643|10024|46|
Hallenberg|NW|138|51111|8620|46|
Laage|MV|292|53926|12347|46|
Hügelsheim|BW|271|48800|8117|46|
Unterschneidheim|BW|258|48933|10367|46|
Haimhausen|BY|55|48315|11554|46|
Oberhaid|BY|140|50126|11805|46|n
Wachenheim an der Weinstraße|RP|16|49440|8180|46|
Sulzfeld|BW|149|49105|8856|46|
Bernsbach|SN|86|50576|12768|46|
Steinhöfel|BB|249|52400|14167|46|
Tengen|BW|159|47821|8661|46|
Mintraching|BY|275|48954|12242|46|
Schacht-Audorf|SH|168|54313|9716|46|
Hochdorf|BW|88|48693|9465|46|
Horgenzell|BW|272|47805|9497|46|
Merzhausen|BW|39|47967|7833|46|
Groß Pankow|BB|270|53120|12050|46|
Karlskron|BY|228|48683|11417|46|
Heimbach|NW|70|50637|6469|46|
Lindhorst|NI|306|52358|9283|46|
Wiggensbach|BY|243|47748|10230|46|
Böbingen an der Rems|BW|258|48820|9921|46|
Pressath|BY|233|49769|11940|46|
Liebenwalde|BB|246|52871|13395|46|
Röttenbach|BY|85|49664|10926|46|
Barby|ST|305|51967|11883|46|
Igensdorf|BY|91|49623|11231|46|
Breitengüßbach|BY|21|49972|10886|46|
Bad Bocklet|BY|17|50266|10079|46|
Lohsa|SN|23|51383|14400|46|
Gersdorf|SN|383|50750|12717|46|
Bad Meinberg|NW|190|51896|8983|46|t
Waldershof|BY|337|49981|12063|46|
Schömberg|BW|381|48210|8760|46|
Boostedt|SH|170|54017|10033|46|
Brunnthal|BY|223|48006|11684|46|
Ahorn|BY|50|50238|10954|46|
Affalterbach|BW|191|48923|9324|46|
Rheinzabern|RP|106|49118|8278|46|
Burgheim|BY|228|48700|11016|46|
Doberschütz|SN|238|51499|12748|46|
Lauchheim|BW|258|48871|10242|46|
Bellenberg|BY|227|48257|10091|46|
Glashütte|SN|332|50852|13780|46|
Rehfelde|BB|218|52534|13909|46|
Rheinbreitbach|RP|235|50617|7233|45|
Waldenburg|SN|383|50876|12599|45|
Bad Saarow|BB|249|52283|14067|45|
Groß-Bieberau|HE|58|49801|8824|45|
Wörthsee|BY|324|48072|11202|45|
Hungen|HE|107|50474|8893|45|
Görwihl|BW|358|47643|8075|45|
Sulzberg|BY|243|47660|10350|45|
Heiligengrabe|BB|261|53145|12362|45|
Emmingen-Liptingen|BW|341|47933|8883|45|
Röhrnbach|BY|98|48739|13523|45|
Hanstedt|NI|124|53267|10017|45|
Philippsthal (Werra)|HE|135|50840|10009|45|
Hagenburg|NI|306|52434|9325|45|
Neuenkirchen|NI|256|52138|8388|45|n
Burgsolms|HE|178|50542|8404|45|t
Unterensingen|BW|88|48654|9358|45|
Landsberg|ST|300|51527|12161|45|
Baindt|BW|272|47850|9667|45|
Wörth|BY|82|48245|11902|45|
Harpstedt|NI|252|52909|8590|45|
Allmendingen|BW|2|48330|9724|45|
Dischingen|BW|130|48700|10367|45|
Wachau|SN|23|51162|13906|45|
Heidstock|SL|277|49256|6882|45|n
Rattelsdorf|BY|21|50015|10889|45|
Röchling-Höhe|SL|302|49271|6835|45|n
Wiesau|BY|337|49908|12189|45|
Burg (Spreewald)|BB|321|51834|14149|45|
Wartenberg|BY|82|48406|11989|45|
Biederitz|ST|147|52150|11717|45|
Uttenreuth|BY|85|49597|11072|45|
Oy-Mittelberg|BY|243|47633|10433|45|
Mammendorf|BY|101|48208|11163|45|
Neuzelle|BB|249|52090|14648|45|
Hartheim|BW|39|47933|7633|45|
Kreischa|SN|332|50945|13755|45|
Maselheim|BW|29|48133|9883|45|
Vogt|BW|272|47767|9767|45|
Gerabronn|BW|314|48971|9920|45|n
Nienburg (Saale)|ST|305|51838|11770|45|
Lucka|TH|3|51097|12333|45|
Wörth an der Donau|BY|275|49001|12405|45|
Rückersdorf|BY|242|49498|11248|45|
Bubenreuth|BY|85|49628|11017|45|
Wöllstein|RP|7|49817|7967|45|
Seeon-Seebruck|BY|338|47967|12467|45|
Bruck in der Oberpfalz|BY|310|49249|12307|45|
Badbergen|NI|256|52633|7983|45|
Velpke|NI|132|52408|10936|45|
Baruth/Mark|BB|336|52045|13503|45|
Chieming|BY|338|47893|12540|45|
Löhnberg|HE|188|50513|8272|45|
Thurnau|BY|174|50025|11394|45|
Daaden|RP|4|50733|7967|44|
Stadtlauringen|BY|312|50187|10362|44|
Neukirchen/Pleiße|SN|383|50802|12384|44|
Stegen|BW|39|47983|7967|44|
Hankensbüttel|NI|108|52733|10600|44|
Hornberg|BW|255|48211|8233|44|
Neureichenau|BY|98|48749|13747|44|
Fronreute|BW|272|47870|9569|44|
Kirchberg an der Jagst|BW|314|49201|9982|44|
Pappenheim|BY|365|48934|10974|44|
Weilerbach|RP|148|49483|7633|44|
Rietz-Neuendorf|BB|249|52228|14175|44|
Güntersleben|BY|380|49870|9905|44|
Fahrenzhausen|BY|96|48353|11555|44|
Müllrose|BB|249|52247|14418|44|
Steißlingen|BW|159|47800|8933|44|
Abstatt|BW|131|49068|9291|44|
Hattorf am Harz|NI|116|51650|10237|44|
Schenkendöbern|BB|321|51957|14635|44|n
Hohentengen|BW|316|48030|9377|44|
Rühen|NI|108|52486|10886|44|
Aindling|BY|1|48514|10953|44|
Freyburg|ST|42|51214|11768|44|
Scheyern|BY|265|48500|11467|44|
Wohldorf-Ohlstedt|HH|121|53693|10131|44|t
Netzschkau|SN|353|50614|12244|44|
Altes Hochschulviertel|NI|38|52274|10528|44|t
Wilster|SH|171|53922|9375|44|
Pretzschendorf|SN|332|50874|13525|44|
Wittgensdorf|SN|48|50883|12870|44|
Tegernheim|BY|275|49024|12173|44|
Stadecken-Elsheim|RP|204|49912|8125|44|
Windhagen|RP|235|50641|7354|44|
Frontenhausen|BY|64|48546|12531|44|
Schechen|BY|291|47929|12124|44|
Gutach im Breisgau|BW|78|48117|7983|44|
Jarplund-Weding|SH|169|54737|9418|44|
Lähden|NI|79|52746|7570|44|
Wyk auf Föhr|SH|164|54691|8567|44|
Harzgerode|ST|125|51642|11143|44|
Altdorf|BW|43|48631|8996|44|
Gessertshausen|BY|14|48329|10733|44|
Beverstedt|NI|54|53434|8819|44|
Dransfeld|NI|116|51499|9762|44|
Reichenbach/Oberlausitz|SN|115|51141|14803|44|
Mahlberg|BW|255|48286|7814|44|
Surwold|NI|79|52978|7515|44|
Seckach|BW|226|49442|9334|44|
Ihrlerstein|BY|153|48933|11867|44|
Iphofen|BY|156|49702|10260|44|
Markersdorf|SN|115|51133|14883|44|
Salzhausen|NI|124|53223|10170|44|
Kraftsdorf|TH|112|50876|11929|44|
Rot|BW|316|47923|9105|44|n
Zell|RP|51|50029|7182|44|
Wanfried|HE|366|51182|10173|43|
Eurasburg|BY|19|47854|11406|43|
Marklohe|NI|236|52669|9142|43|
Riederich|BW|280|48560|9269|43|
Eisingen|BW|81|48950|8667|43|
Ostrau|SN|184|51206|12884|43|n
Ötigheim|BW|271|48891|8234|43|
Otterfing|BY|214|47909|11676|43|
Giebelstadt|BY|380|49653|9944|43|
Schnaittenbach|BY|9|49547|12002|43|
Gingen an der Fils|BW|114|48660|9781|43|
Bevern|NI|142|51858|9494|43|
Engelsbrand|BW|81|48833|8650|43|
Wolkenstein|SN|86|50656|13071|43|
Seehausen|ST|326|52889|11752|43|
Tambach-Dietharz|TH|110|50792|10616|43|
Möhrendorf|BY|85|49633|11000|43|
Asbach-Bäumenheim|BY|65|48683|10817|43|
Kaisheim|BY|65|48768|10796|43|
Bürgstadt|BY|215|49715|9269|43|
Metten|BY|59|48855|12916|43|
Mittelherwigsdorf|SN|115|50917|14767|43|
Niederau|SN|210|51177|13546|43|
Kürnach|BY|380|49850|10033|43|
Großreuth bei Schweinau|BY|102|49434|11023|43|t
Ofterdingen|BW|342|48417|9033|43|
Ellerbek|SH|166|53658|9870|43|
Burg (Dithmarschen)|SH|161|53997|9259|43|
Inzell|BY|338|47763|12752|43|
Eriskirch|BW|33|47625|9542|43|
Glonn|BY|72|47988|11867|43|
Lemberg|RP|335|49173|7651|43|
Neuburg am Inn|BY|263|48506|13447|43|
Nastätten|RP|284|50199|7859|43|
Schelfstadt|MV|313|53634|11417|43|t
Niederndodeleben|ST|44|52134|11501|43|
Oberteuringen|BW|33|47724|9470|43|
Malsfeld|HE|309|51091|9539|43|
Oppenweiler|BW|278|48983|9458|42|
Aldersbach|BY|263|48590|13090|42|
Bad Wiessee|BY|214|47717|11717|42|
Feldafing|BY|324|47946|11293|42|
Deining|BY|229|49226|11540|42|
Aßling|BY|72|47993|12006|42|
Schlotheim|TH|347|51246|10658|42|
Albershausen|BW|114|48691|9565|42|
Leutersdorf|SN|115|50950|14650|42|
Pockau|SN|86|50700|13233|42|
Kirchberg im Wald|BY|274|48900|13182|42|
Wienhausen|NI|46|52580|10189|42|
Pressig|BY|173|50352|11310|42|
Neubukow|MV|292|54032|11674|42|
Odelzhausen|BY|55|48309|11199|42|
Großhabersdorf|BY|102|49400|10783|42|
Elmenhorst-Lichtenhagen|MV|292|54156|12011|42|
Nüdlingen|BY|17|50221|10123|42|
Bodman-Ludwigshafen|BW|159|47818|9055|42|
Freudenberg|BY|9|49483|11983|42|
Tiefenort|TH|360|50840|10166|42|
Vellberg|BW|314|49084|9879|42|
Althütte|BW|278|48916|9570|42|
Schonach im Schwarzwald|BW|311|48142|8203|42|
Ummendorf|BW|29|48067|9833|42|
Trebsen/Mulde|SN|184|51289|12755|42|
Seeheilbad Graal-Müritz|MV|292|54251|12251|42|
Bad Schmiedeberg|ST|373|51685|12735|42|
Welzow|BB|321|51584|14171|42|
Loitz|MV|209|53442|13388|42|n
Döhlau|BY|140|50283|11950|42|
Neubeuern|BY|291|47774|12140|42|
Strehla|SN|210|51352|13227|42|
Dahlem|NW|89|50386|6548|42|
Altenmarkt|BY|291|47780|12136|42|n
Güsten|ST|305|51796|11612|42|
Rheinböllen|RP|282|50011|7672|42|
Vierkirchen|BY|55|48367|11467|42|
Tessin|MV|292|54028|12465|42|
Trusetal|TH|307|50783|10417|42|
Untersiemau|BY|50|50194|10974|42|
Owingen|BW|33|47810|9172|42|
Hesel|NI|183|53300|7600|42|
Rötha|SN|184|51198|12414|41|
Lauenau|NI|306|52274|9369|41|
Scheidegg|BY|189|47581|9848|41|
Tanna|TH|299|50495|11857|41|
Tabarz|TH|110|50875|10516|41|
Remptendorf|TH|299|50533|11650|41|
Regis-Breitingen|SN|184|51089|12438|41|
Aichhalden|BW|297|48267|8402|41|
Vöhringen|BW|297|48334|8664|41|
Großrinderfeld|BW|201|49665|9734|41|
Lanstrop|NW|346|51575|7568|41|n
Neukloster|MV|239|53866|11685|41|
Kochel am See|BY|19|47659|11368|41|
Allendorf an der Lahn|HE|107|50551|8620|41|n
Vöhrenbach|BW|311|48050|8300|41|
Gröningen|ST|44|51937|11216|41|
Feldstadt|MV|313|53623|11407|41|t
Nehren|BW|342|48431|9070|41|
Unterlüß|NI|46|52835|10297|41|
Grabenstätt|BY|338|47845|12543|41|
Lautertal|BY|50|50333|10967|41|
Hauenstein|RP|335|49192|7855|41|
Werdervorstadt|MV|313|53639|11428|41|t
Gößweinstein|BY|91|49769|11338|41|
Massing|BY|296|48391|12610|41|
Woldegk|MV|209|53461|13584|41|
Tauche|BB|249|52150|14167|41|
Fridolfing|BY|338|47998|12826|41|
Ober-Olm|RP|204|49937|8189|41|
Niedernhall|BW|141|49295|9616|41|
Spiegelau|BY|98|48915|13362|41|
Eschau|BY|215|49819|9259|41|
Wolpertswende|BW|272|47895|9612|41|
Kraiburg am Inn|BY|221|48182|12431|41|
Empfingen|BW|97|48393|8710|41|
Wilhelmsthal|BY|173|50311|11373|41|
Gieboldehausen|NI|116|51610|10216|41|
Unterjettingen|BW|43|48562|8784|41|n
Egeln|ST|305|51944|11433|41|
Poppenhausen|BY|312|50100|10142|41|
Geyer|SN|86|50626|12921|41|
Sörup|SH|169|54717|9667|41|
Fronhausen|HE|207|50700|8700|41|
Elbingerode|ST|125|51770|10806|41|
Gechingen|BW|45|48695|8829|41|
Inning am Ammersee|BY|324|48076|11152|41|
Sankt Blasien|BW|358|47762|8127|41|
Meeder|BY|50|50321|10907|41|
Baumholder|RP|31|49617|7334|41|
Grettstadt|BY|312|49983|10317|41|
Gräfenberg|BY|91|49644|11250|41|
Wietzendorf|NI|128|52917|9983|41|
Gößnitz|TH|3|50889|12433|41|
Lauscha|TH|319|50477|11160|41|
Sankt Wolfgang|BY|82|48217|12133|41|
Unterbreizbach|TH|360|50817|9983|41|
Gornau/Erzgebirge|SN|86|50759|13037|41|
Gemünden an der Wohra|HE|357|50974|8970|41|n
Maulburg|BW|194|47646|7782|40|
Offingen|BY|117|48483|10362|40|
Bad Karlshafen|HE|150|51643|9455|40|
Triptis|TH|299|50736|11870|40|
Bad Liebenstein|TH|360|50816|10351|40|
Gumtow|BB|270|52983|12250|40|
Sankt Peter-Ording|SH|164|54304|8641|40|
Neckarbischofsheim|BW|285|49296|8964|40|
Freudenberg|BW|201|49754|9328|40|
Seßlach|BY|50|50190|10842|40|
Otterbach|RP|148|49486|7734|40|
Mögglingen|BW|258|48823|9962|40|
Raschau|SN|86|50531|12833|40|
Ruhland|BB|247|51458|13866|40|
Großwallstadt|BY|215|49879|9153|40|
Triebes|TH|112|50685|12020|40|
Volkmarode|NI|38|52290|10599|40|n
Merzen|NI|256|52483|7833|40|
Tapfheim|BY|65|48673|10684|40|
Alten Buseck|HE|107|50622|8753|40|n
Rockenberg|HE|370|50430|8737|40|
Thyrnau|BY|263|48617|13533|40|
Traitsching|BY|47|49150|12650|40|
Nerchau|SN|184|51271|12789|40|
Üchtelhausen|BY|312|50092|10269|40|
Wildenfels|SN|383|50668|12609|40|
Gemmrigheim|BW|191|49028|9156|40|
Gliesmarode|NI|38|52279|10557|40|t
Neukirchen|BY|47|49260|12969|40|n
Neukirchen beim Heiligen Blut|BY|47|49259|12969|40|
Beierfeld|SN|86|50565|12790|40|
Finsing|BY|82|48216|11824|40|
Schmöckwitz|BE|27|52375|13650|40|t
Maikammer|RP|334|49305|8132|40|
Rhede|NI|79|53060|7271|40|
Waldaschaff|BY|13|49975|9302|40|
Sennfeld|BY|312|50039|10260|40|
Zörbig|ST|11|51629|12117|40|
Plattenburg|BB|270|52959|12030|40|n
Großbettlingen|BW|88|48590|9308|40|
Münsing|BY|19|47900|11367|40|
Wenden|NI|108|52324|10514|40|n
Bernstadt auf dem Eigen|SN|115|51047|14828|40|
Kröpelin|MV|292|54070|11795|40|
Rettenberg|BY|243|47574|10292|40|
Aying|BY|223|47970|11778|40|
Bad Buchau|BW|29|48062|9612|40|
Hütschenhausen|RP|148|49417|7483|40|
Tann|BY|296|48315|12893|40|
Billigheim-Ingenheim|RP|334|49137|8091|40|
Weiherhammer|BY|233|49633|12067|40|
Zell am Main|BY|380|49812|9870|40|
Krostitz|SN|238|51462|12454|40|
Zolling|BY|96|48450|11767|40|
Bad Muskau|SN|115|51550|14712|40|
Herzlake|NI|79|52685|7600|40|
Eberhardzell|BW|29|48000|9817|40|
Bodenwöhr|BY|310|49271|12302|40|
Schiltach|BW|297|48289|8342|40|
Schwebheim|BY|312|49990|10248|40|
Bad Elster|SN|353|50282|12234|40|
Brück|BB|269|52198|12769|40|
Rheinbrohl|RP|235|50500|7333|40|
Sprendlingen|RP|204|49867|7983|40|
Liebenau|NI|236|52604|9097|40|
Marktrodach|BY|173|50250|11383|40|
Biessenhofen|BY|259|47831|10640|40|
Großrückerswalde|SN|86|50633|13117|40|
Reichenberg|BY|380|49732|9915|40|
Piesteritz|ST|373|51870|12598|40|t
Amstetten|BW|2|48579|9874|39|
Baunach|BY|21|49986|10852|39|
Krauschwitz|SN|115|51522|14712|39|
Kühbach|BY|1|48491|11187|39|
Bad Fredeburg|NW|138|51189|8310|39|n
Hirschfelde|SN|115|50944|14885|39|
Lambrecht|RP|16|49371|8073|39|
Moorrege|SH|166|53667|9667|39|
Bad Überkingen|BW|114|48600|9796|39|
Falkenhain|SN|184|51399|12871|39|
Tespe|NI|124|53396|10411|39|
Mietingen|BW|29|48183|9900|39|
Büchlberg|BY|263|48671|13521|39|
Utting am Ammersee|BY|180|48026|11086|39|
Leubsdorf|SN|217|50800|13167|39|
Achstetten|BW|29|48259|9898|39|
Hohndorf|SN|86|50740|12681|39|
Querum -  Wabenkamp|NI|38|52295|10568|39|t
Lauf|BW|255|48650|8133|39|
Winkelhaid|BY|242|49390|11299|39|
Hecklingen|ST|305|51847|11534|39|
Langenbernsdorf|SN|383|50756|12327|39|
Nordbahnhof|NI|38|52279|10525|39|t
Winzer|BY|59|48723|13078|39|
Greußen|TH|176|51230|10944|39|
Hoya|NI|236|52808|9140|39|
Falkenberg|BY|296|48462|12730|39|
Dietingen|BW|297|48205|8649|39|
Gernrode|ST|125|51726|11139|39|
Ebelsbach|BY|127|49986|10674|39|
Bad Münster am Stein-Ebernburg|RP|18|49812|7845|39|
Kirchenlamitz|BY|378|50152|11948|39|
Obing|BY|338|48000|12405|39|
Adlkofen|BY|181|48550|12267|39|
Hagen im Bremischen|NI|54|53357|8643|39|
Hallerndorf|BY|91|49759|10980|39|
Rossau|SN|217|51000|13067|39|
Bad Köstritz|TH|112|50930|12010|39|
Hohenpeißenberg|BY|362|47800|11000|39|
Pausa|SN|353|50582|11997|39|
Steinach|BW|255|48300|8050|39|
Wäschenbeuren|BW|114|48760|9687|39|
Neckarsteinach|HE|26|49407|8843|39|
Leiblfing|BY|328|48776|12518|39|
Lychen|BB|343|53212|13315|39|
Messel|HE|58|49938|8741|39|
Amelinghausen|NI|197|53124|10213|39|
Johannesberg|BY|13|50032|9142|39|
Kirchheim|HE|135|50833|9567|39|
Ichtershausen|TH|144|50876|10970|39|
Bürgerpark|NI|38|52251|10528|39|t
Alfhausen|NI|256|52500|7950|39|
Bönningstedt|SH|166|53667|9917|39|
Stützengrün|SN|86|50533|12533|39|
Neufahrn|BY|221|48256|12441|38|n
Buchenberg|BY|243|47696|10239|38|
Neudrossenfeld|BY|174|50017|11500|38|
Eschede|NI|46|52735|10235|38|
Thallwitz|SN|184|51433|12683|38|
Rennerod|RP|369|50608|8067|38|
Kreut|BY|19|47799|11483|38|n
Süderbrarup|SH|169|54633|9783|38|
Mehlingen|RP|148|49491|7855|38|
Durbach|BW|255|48494|8017|38|
Schondorf am Ammersee|BY|180|48053|11091|38|
Eging|BY|181|48463|12190|38|n
Rickenbach|BW|358|47619|7979|38|
Mulfingen|BW|141|49340|9801|38|
Gosheim|BW|341|48134|8754|38|
Berga/Elster|TH|112|50752|12164|38|
Kiedrich|HE|288|50040|8085|38|
Steinwiesen|BY|173|50294|11463|38|
Schöllkrippen|BY|13|50086|9247|38|
Breuna|HE|150|51416|9185|38|
Gerstungen|TH|360|50967|10067|38|
Wurzbach|TH|299|50464|11538|38|
Kreuzwertheim|BY|200|49768|9518|38|
Neckartailfingen|BW|88|48612|9264|38|
Untereisesheim|BW|131|49211|9202|38|
Lübtheen|MV|193|53301|11084|38|
Mistelgau|BY|24|49913|11466|38|
Nobitz|TH|3|50976|12486|38|
Vacha|TH|360|50828|10022|38|
Kruft|RP|208|50383|7333|38|
Mascherode|NI|375|52223|10566|38|n
Altenmünster|BY|14|48465|10591|38|
Aukrug|SH|168|54083|9783|38|
Obernzell|BY|263|48555|13637|38|
Zaberfeld|BW|131|49056|8927|38|
Thierhaupten|BY|14|48565|10909|38|
Neuhausen|BW|159|47838|8774|38|n
Schildau|SN|238|51457|12930|38|
Osterwieck|ST|125|51970|10710|38|
Upgant-Schott|NI|15|53517|7283|38|
Wahrenholz|NI|108|52617|10600|38|
Badenweiler|BW|39|47802|7672|38|
Sigmaringendorf|BW|316|48066|9262|38|
Groß-Rohrheim|HE|26|49721|8483|38|
Marklkofen|BY|64|48550|12567|38|
Mittelbiberach|BW|29|48083|9750|38|
Buggingen|BW|39|47848|7638|38|
Wurmlingen|BW|341|48000|8783|38|
Sailauf|BY|13|50025|9259|38|
Wiesa|SN|86|50611|13014|38|
Börnsen|SH|163|53476|10282|38|
Hohnstein|SN|332|50980|14114|38|
Gars am Inn|BY|221|48154|12278|38|
Langerringen|BY|14|48146|10759|38|
Malschwitz|SN|23|51238|14522|38|
Tittling|BY|263|48726|13382|38|
Grünsfeld|BW|201|49610|9747|37|
Kirchberg|RP|282|49944|7407|37|
Eschershausen|NI|142|51927|9643|37|
Langewiesen|TH|144|50672|10971|37|
Bitz|BW|381|48244|9091|37|
Ludwigsstadt|BY|173|50486|11387|37|
Maroldsweisach|BY|127|50196|10660|37|
Bad Kleinen|MV|239|53771|11472|37|
Schlierbach|BW|114|48674|9518|37|
Ehekirchen|BY|228|48633|11100|37|
Kanzlerfeld|NI|38|52286|10457|37|n
Pfaffing|BY|291|48055|12109|37|
Wössingen|BW|149|49012|8608|37|n
Hettstadt|BY|380|49799|9815|37|
Deidesheim|RP|16|49408|8184|37|
Happurg|BY|242|49494|11471|37|
Kranichfeld|TH|364|50854|11201|37|
Wasungen|TH|307|50662|10370|37|
Langenwetzendorf|TH|112|50679|12094|37|
Göllheim|RP|66|49595|8051|37|
Lauterhofen|BY|229|49368|11603|37|
Berge|NI|256|52623|7746|37|
Tegernsee|BY|214|47712|11758|37|
Uttenweiler|BW|29|48150|9617|37|
Goldberg|MV|193|53589|12088|37|
Königswartha|SN|23|51310|14328|37|
Oberschöna|SN|217|50898|13254|37|
Zschadraß|SN|184|51138|12818|37|
Sankt Michaelisdonn|SH|161|53983|9117|37|
Öhningen|BW|159|47662|8887|37|
Bad Bellingen|BW|194|47732|7558|37|
Steinhöring|BY|72|48087|12031|37|
Hebertsfelden|BY|296|48406|12823|37|
Holzheim|BY|63|48514|10531|37|
Langenbach|BY|96|48433|11850|37|
Mildenau|SN|86|50587|13073|37|
Melverode|NI|38|52230|10525|37|n
Mertingen|BY|65|48657|10806|37|
Donaustauf|BY|275|49033|12205|37|
Breitenbrunn/Erzgebirge|SN|86|50476|12766|37|
Hohenthann|BY|181|48661|12092|37|
Lichtenau|BY|12|49160|10379|37|n
Schönwald|BY|378|50200|12085|37|
Gau-Odernheim|RP|7|49785|8194|37|
Schönewalde|BB|76|51679|13602|37|
Ellingen|BY|365|49061|10968|37|
Ostseebad Zinnowitz|MV|354|54077|13911|37|n
Jemgum|NI|183|53267|7383|37|
Raguhn|ST|11|51712|12275|37|
Wehingen|BW|341|48145|8792|37|
Ostheim vor der Rhön|BY|290|50460|10231|37|
Schöneck/Vogtland|SN|353|50390|12327|37|
Deutsch Evern|NI|197|53200|10433|37|
Amendingen|BY|211|48003|10179|37|n
Heimenkirch|BY|189|47630|9903|37|
Farchant|BY|103|47530|11112|37|
Gatow|BE|27|52483|13183|37|t
Weißensee|TH|333|51200|11069|37|
Hondelage|NI|132|52314|10606|37|n
Helmstadt-Bargen|BW|285|49314|8997|37|
Tennenbronn|BW|297|48190|8352|37|
Oberrot|BW|314|49014|9667|37|
Hofkirchen|BY|263|48678|13119|37|
Bermatingen|BW|33|47733|9350|37|
Goldkronach|BY|24|50011|11688|37|
Wurmannsquick|BY|296|48353|12786|37|
Bahlingen am Kaiserstuhl|BW|78|48121|7740|37|
Buch|BY|227|48225|10181|37|
Sankt Egidien|SN|383|50786|12624|37|
Penzing|BY|180|48075|10928|37|
Bad Ditzenbach|BW|114|48588|9704|37|
Gehren|TH|144|50648|11005|37|
Guntersblum|RP|204|49798|8346|37|
Marktbreit|BY|156|49665|10148|37|
Kirchroth|BY|328|48950|12550|36|
Bad Heilbrunn|BY|19|47747|11459|36|
Mildstedt|SH|164|54467|9100|36|
Langenbrettach|BW|131|49226|9418|36|
Föritz|TH|319|50342|11232|36|
Sonnewalde|BB|76|51692|13647|36|
Hirschhorn|HE|26|49446|8896|36|
Diespeck|BY|232|49600|10633|36|
Heiligenstadt|BY|21|49863|11172|36|
Ursensollen|BY|9|49402|11755|36|
Markt Rettenbach|BY|348|47947|10396|36|
Marktleugast|BY|174|50173|11634|36|
Bissingen an der Teck|BW|88|48599|9492|36|
Plate|MV|193|53552|11509|36|
Viereth-Trunstadt|BY|21|49922|10777|36|
Kirchdorf an der Iller|BW|29|48077|10126|36|
Massenbachhausen|BW|131|49178|9043|36|
Waldalgesheim|RP|204|49950|7833|36|
Grainau|BY|103|47476|11024|36|
Langenlonsheim|RP|18|49900|7900|36|
Marktleuthen|BY|378|50130|12002|36|
Simbach|BY|64|48566|12739|36|
Mühlhausen-Ehingen|BW|159|47811|8812|36|
Jeßnitz|ST|11|51683|12300|36|
Dauchingen|BW|311|48090|8550|36|
Schlier|BW|272|47770|9674|36|
Lützen|ST|42|51257|12142|36|
Weil|BY|180|48117|10922|36|
Haina (Kloster)|HE|357|51028|8974|36|
Dorum|NI|54|53688|8567|36|
Moorenweis|BY|101|48156|11078|36|
Radibor|SN|23|51245|14398|36|
Kirtorf|HE|352|50769|9104|36|
Wyhl am Kaiserstuhl|BW|78|48166|7649|36|
Bad Steben|BY|140|50366|11644|36|
Erlau|SN|217|51009|12946|36|
Michelfeld|BW|314|49098|9679|36|
Meißenheim|BW|255|48410|7773|36|
Marschacht|NI|124|53415|10375|36|
Haldenwang|BY|243|47800|10350|36|
Grafrath|BY|101|48117|11167|36|
Wallhausen|BW|314|49210|10062|36|
Ölbronn-Dürrn|BW|81|48967|8750|36|
Hausen|BY|91|49690|11032|36|
Drage|NI|124|53417|10267|36|
Hechthausen|NI|54|53640|9239|36|
Zahna|ST|373|51914|12786|36|
Halsbrücke|SN|217|50950|13350|36|
Rott|BY|291|47920|12088|36|n
Tarmstedt|NI|294|53225|9078|36|
Gräfenroda|TH|144|50748|10811|36|
Schnelldorf|BY|12|49200|10183|36|
Weischlitz|SN|353|50450|12067|36|
Welden|BY|14|48455|10661|36|
Bosau|SH|165|54098|10436|36|
Wingst|NI|54|53736|9080|36|
Mirow|MV|193|53505|11503|36|n
Orscholz|SL|212|49506|6525|36|n
Liebenau|HE|150|51497|9282|36|
Bissingen|BY|63|48717|10618|36|
Owschlag|SH|168|54393|9592|36|
Großbothen|SN|184|51188|12751|36|
Neukieritzsch|SN|184|51150|12411|36|
Niederaichbach|BY|181|48600|12317|36|
Edemissen|NI|264|52387|10261|36|
Kralenriede|NI|38|52307|10528|36|t
Warngau|BY|214|47832|11722|36|
Priestewitz|SN|210|51250|13517|35|
Friedland|BB|56|52105|14264|35|
Wiesenfelden|BY|328|49041|12540|35|
Münchhausen|HE|207|50961|8718|35|
Kirchberg an der Murr|BW|278|48943|9341|35|
Werbach|BW|201|49671|9639|35|
Bodenfelde|NI|240|51640|9556|35|
Icking|BY|19|47950|11433|35|
Weißenberg|SN|23|51196|14659|35|
Nickenich|RP|208|50414|7327|35|
Risum-Lindholm|SH|164|54758|8869|35|
Satrup|SH|169|54692|9606|35|
Ursberg|BY|117|48264|10446|35|
Rust|BW|255|48267|7733|35|
Eschlkam|BY|47|49299|12916|35|
Friolzheim|BW|81|48833|8833|35|
Amerang|BY|291|47991|12308|35|
Burgrieden|BW|29|48233|9933|35|
Frankenau|HE|357|51093|8934|35|
Oberjettingen|BW|43|48575|8776|35|n
Schnaitsee|BY|338|48067|12367|35|
Dargun|MV|209|53901|12850|35|
Owen|BW|88|48587|9450|35|
Neckarwestheim|BW|131|49047|9190|35|
Epfendorf|BW|297|48250|8600|35|
Stadtsteinach|BY|174|50164|11504|35|
Anrode|TH|347|51267|10333|35|
Geisa|TH|360|50715|9951|35|
Zornheim|RP|204|49890|8225|35|
Hohentengen am Hochrhein|BW|358|47570|8432|35|
Warmsen|NI|236|52457|8850|35|
Mönkeberg|SH|167|54350|10183|35|
Sohren|RP|282|49933|7317|35|
Spraitbach|BW|258|48881|9762|35|
Rötz|BY|47|49343|12530|35|
Unterwössen|BY|338|47733|12467|35|
Weißenstadt|BY|378|50102|11888|35|
Riegel am Kaiserstuhl|BW|78|48151|7749|35|
Mötzingen|BW|43|48533|8774|35|
Konradsreuth|BY|140|50267|11850|35|
Eisingen|BY|380|49760|9831|35|
Bornhöved|SH|170|54067|10233|35|
Carlsberg|RP|16|49504|8042|35|
Hohenau|BY|98|48850|13488|35|
Floß|BY|233|49724|12276|35|
Sankt Katharinen|RP|235|50583|7383|35|
Anzing|BY|72|48152|11853|35|
Himmelkron|BY|174|50067|11600|35|
Plößberg|BY|337|49920|11869|35|n
Amtzell|BW|272|47700|9750|35|
Spreenhagen|BB|249|52343|13877|35|
Wasserlosen|BY|312|50095|10030|35|
Steinbach|BY|174|50153|11651|35|n
Bad Klosterlausnitz|TH|298|50917|11867|35|
Halblech|BY|259|47632|10820|35|
Seebad Heringsdorf|MV|354|53954|14168|35|n
Eching|BY|181|48500|12067|35|
Burgstetten|BW|278|48928|9372|35|
Thaleischweiler-Fröschen|RP|335|49267|7583|35|
Albersdorf|SH|161|54150|9283|35|
Annaburg|ST|373|51733|13047|35|
Vettelschoß|RP|235|50617|7350|35|
Petritor - West|NI|38|52266|10494|35|t
Breitenbrunn|BY|310|49364|12020|35|n
Glattbach|BY|13|50008|9150|35|
Loiching|BY|64|48617|12433|35|
Claußnitz|SN|217|50933|12883|35|
Luhe-Wildenau|BY|233|49584|12149|35|
Schwangau|BY|259|47577|10734|35|
Belgershain|SN|184|51233|12550|35|
Groß Grönau|SH|163|53800|10750|35|
Bösingen|BW|297|48233|8550|35|
Mansfeld|ST|206|51592|11452|35|
Schwindegg|BY|221|48272|12260|35|
Tiefenbach|BY|181|48500|12100|35|
Mauer|BW|285|49341|8800|34|
Nesselwang|BY|259|47623|10502|34|
Merenberg|HE|188|50507|8192|34|
Beuren|BW|88|48569|9404|34|
Biberbach|BY|14|48518|10811|34|
Stammham|BY|82|48296|11870|34|n
Langenenslingen|BW|29|48148|9378|34|
Klein-Winternheim|RP|204|49938|8212|34|
Rodenbach|RP|16|49574|8107|34|n
Oberaula|HE|309|50850|9467|34|
Urmitz|RP|208|50417|7517|34|
Bischoffen|HE|178|50700|8450|34|
Göda|SN|23|51178|14320|34|
Mühlheim am Bach|BW|97|48379|8697|34|n
Oranienbaum|ST|373|51799|12406|34|
Rimsting|BY|291|47881|12337|34|
Bärnau|BY|337|49811|12433|34|
Notzingen|BW|88|48671|9457|34|
Hildrizhausen|BW|43|48624|8966|34|
Forstinning|BY|72|48169|11912|34|
Wallerstein|BY|65|48887|10476|34|
Gilserberg|HE|309|50950|9067|34|
Dahlenburg|NI|197|53188|10736|34|
Polling|BY|221|48217|12567|34|
Warin|MV|239|53800|11705|34|
Laberweinting|BY|328|48800|12317|34|
Stauchitz|SN|210|51244|13214|34|
Wackersberg|BY|19|47733|11550|34|
Bergtheim|BY|380|49900|10067|34|
Hasloh|SH|166|53695|9917|34|
Hoisdorf|SH|172|53650|10317|34|
Neuhaus-Schierschnitz|TH|319|50312|11240|34|
Fürstenstein|BY|263|48717|13333|34|
Joachimsthal|BB|22|52979|13745|34|
Randersacker|BY|380|49760|9983|34|
Alterhofen|BY|328|48847|12620|34|n
Niederorschel|TH|73|51372|10424|34|
Krakow am See|MV|292|53652|12270|34|
Münchenbernsdorf|TH|112|50821|11932|34|
Windach|BY|180|48067|11033|34|
Kirchenthumbach|BY|233|49749|11725|34|
Lebus|BB|218|52427|14532|34|
Kisdorf|SH|170|53817|10017|34|
Ahlbeck|MV|354|53670|14186|34|
Eigeltingen|BW|159|47858|8898|34|
Colbitz|ST|44|52317|11605|34|
Wolfegg|BW|272|47820|9795|34|
Benediktbeuern|BY|19|47706|11415|34|
Kleinheubach|BY|215|49721|9214|34|
Münstermaifeld|RP|208|50246|7362|34|
Rautheim|NI|375|52240|10587|34|n
Wilhelmsfeld|BW|285|49471|8754|34|
Brome|NI|108|52600|10938|34|
Freden (Leine)|NI|137|51928|9894|34|
Schernberg|TH|176|51328|10769|34|
Bockhorn|BY|82|48315|11987|34|
Trierweiler|RP|340|49762|6560|34|
Steinigtwolmsdorf|SN|23|51063|14345|34|
Cadenberge|NI|54|53769|9063|34|
Neuental|HE|309|51000|9217|34|
Heßdorf|BY|85|49627|10910|34|
Freiensteinau|HE|352|50425|9403|34|
Palling|BY|338|48002|12637|34|
Bad Holzhausen|NW|216|52290|8540|34|n
Großharthau|SN|23|51107|14099|34|
Hatzfeld (Eder)|HE|357|50993|8546|34|
Jandelsbrunn|BY|98|48733|13700|34|
Hamm|RP|4|50765|7678|34|
Buch|BY|181|48652|12163|34|n
Dipperz|HE|100|50543|9796|34|
Großweitzschen|SN|217|51158|13045|34|
Dänischenhagen|SH|168|54428|10126|34|
Michelbach an der Bilz|BW|314|49070|9762|34|
Neuhaus am Inn|BY|263|48461|13421|33|
Barchfeld|TH|364|50829|11180|33|n
Türkenfeld|BY|101|48105|11083|33|
Eystrup|NI|236|52779|9213|33|
Türnich|NW|281|50859|6755|33|n
Redwitz an der Rodach|BY|187|50173|11208|33|
Burgoberbach|BY|12|49233|10583|33|
Bempflingen|BW|88|48572|9268|33|
Lamstedt|NI|54|53633|9100|33|
Malsch|BW|285|49247|8683|33|
Meckenheim|RP|16|49404|8239|33|
Siegenburg|BY|153|48754|11848|33|
Viewegs Garten|NI|38|52258|10538|33|t
Zschepplin|SN|238|51500|12600|33|
Ettringen|BY|348|48100|10650|33|
Rohr|BY|295|49341|10890|33|
Simmelsdorf|BY|242|49598|11339|33|
Sasbach am Kaiserstuhl|BW|78|48138|7616|33|
Ohlstadt|BY|103|47633|11233|33|
Schalkau|TH|319|50395|11007|33|
Au am Rhein|BW|271|48950|8233|33|
Buchenbach|BW|39|47961|8009|33|
Frauenstein|SN|217|50803|13538|33|
Offenberg|BY|59|48862|12863|33|
Bodenmais|BY|274|49067|13100|33|
Gnoien|MV|292|53969|12711|33|
Behringen|TH|144|50773|11014|33|n
Melbeck|NI|197|53183|10400|33|
Rohr in Niederbayern|BY|153|48768|11972|33|
Gensingen|RP|204|49900|7933|33|
Falkenstein|BY|47|49098|12488|33|
Fränkisch-Crumbach|HE|248|49746|8859|33|
Hunderdorf|BY|328|48892|12674|33|
Wildflecken|BY|17|50378|9911|33|
Bürgel|TH|298|50942|11756|33|
Sachsen|BY|12|49290|10660|33|
Sülfeld|SH|170|53800|10233|33|
Rinchnach|BY|274|48950|13201|33|
Straßkirchen|BY|328|48831|12721|33|
Wesenberg|MV|209|53280|12969|33|
Schrecksbach|HE|309|50833|9283|33|
Schuttertal|BW|255|48267|7950|33|
Grafenrheinfeld|BY|312|50000|10200|33|
Eberstadt|BW|131|49180|9321|33|
Lindow|BB|261|52967|12985|33|n
Burgbrohl|RP|0|50455|7277|33|
Jevenstedt|SH|168|54233|9667|33|
Höpfingen|BW|226|49602|9429|33|
Weidhausen bei Coburg|BY|50|50204|11140|33|
Rickling|SH|170|54017|10167|33|
Kettig|RP|208|50400|7467|33|
Neuhausen/Erzgebirge|SN|217|50676|13468|33|
Burtenbach|BY|117|48340|10453|33|
Ellhofen|BW|131|49147|9322|33|
Illerrieden|BW|2|48270|10052|33|
Poppenricht|BY|9|49476|11798|33|
Thalmassing|BY|275|48912|12155|33|
Bismark (Altmark)|ST|326|52662|11556|33|
Ottenhofen|BW|271|48736|8130|33|n
Jöhstadt|SN|86|50512|13095|33|
Selsingen|NI|294|53373|9213|33|
Vordorf|NI|108|52365|10520|33|
Birkenheide|RP|286|49481|8262|33|
Mettenheim|BY|221|48267|12467|33|
Kobern-Gondorf|RP|208|50302|7456|33|
Eußenheim|BY|200|49986|9809|33|
Niedersachswerfen|TH|237|51551|10766|33|
Lohmen|SN|332|50988|14003|32|
Buckenhof|BY|85|49593|11050|32|
Eicklingen|NI|46|52550|10184|32|
Gundelsheim|BY|21|49937|10920|32|
Lustadt|RP|106|49245|8274|32|
Seukendorf|BY|102|49488|10880|32|
Alling|BY|101|48140|11301|32|
Ortenberg|BW|255|48452|7972|32|
Geising|SN|332|50757|13793|32|
Königheim|BW|201|49620|9596|32|
Plessa|BB|76|51467|13617|32|
Altenstadt|BY|362|47824|10875|32|
Elterlein|SN|86|50577|12868|32|
Otterstadt|RP|286|49372|8448|32|
Neumark|SN|353|50660|12356|32|
Mettlach|SL|212|49495|6586|32|
Baddeckenstedt|NI|375|52083|10233|32|
Fridingen an der Donau|BW|341|48020|8923|32|
Hagen|NI|38|52268|10525|32|n
Scharnebeck|NI|197|53292|10502|32|
Lauben|BY|243|47783|10300|32|
Reinsberg|SN|217|51008|13365|32|
Pettendorf|BY|310|49355|12359|32|n
Westhofen|RP|7|49704|8248|32|
Hauswalde|SN|23|51152|14086|32|n
Ulmen|RP|51|50209|6979|32|
Künzing|BY|59|48667|13083|32|
Waggum|NI|108|52326|10558|32|n
Hilgertshausen-Tandern|BY|55|48430|11354|32|
Ulrichstein|HE|352|50576|9193|32|
Biberach|BW|255|48610|8277|32|n
Wünschendorf|TH|112|50797|12098|32|
Margetshöchheim|BY|380|49838|9864|32|
Dermbach|TH|360|50714|10118|32|
Egenhofen|BY|101|48283|11167|32|
Hordel|NW|32|51498|7176|32|t
Graben|BY|14|48187|10822|32|
Holzweißig|ST|11|51598|12308|32|
Marksuhl|TH|360|50917|10200|32|
Gerolsbach|BY|265|48493|11362|32|
Zarrentin|MV|193|53551|10916|32|
Buttenheim|BY|21|49804|11030|32|
Dassow|MV|239|53911|10976|32|
Bischofsmais|BY|274|48918|13082|32|
Herdwangen-Schönach|BW|316|47850|9200|32|
Tüßling|BY|6|48212|12600|32|
Höhn|RP|369|50617|7983|32|
Jarmen|MV|354|53924|13340|32|
Wasserburg|BY|117|48441|10269|32|n
Fraunberg|BY|82|48367|12000|32|
Furth|BY|181|48406|12381|32|n
Auma|TH|112|50700|11900|32|
Großolbersdorf|SN|86|50700|13083|32|
Rositz|TH|3|51017|12364|32|
Klütz|MV|239|53965|11164|32|
Neuweiler|BW|45|48667|8600|32|
Polling|BY|362|47811|11132|32|
Sankt Kilian|TH|136|50528|10763|32|
Villingendorf|BW|297|48200|8583|32|
Veilsdorf|TH|136|50409|10810|32|
Lamspringe|NI|137|51961|10011|32|
Stromberg|RP|369|50458|7600|32|n
Weyarn|BY|214|47858|11799|32|
Prichsenstadt|BY|156|49819|10348|32|
Legau|BY|348|47856|10130|32|
Rieden an der Kötz|BY|117|48385|10257|32|n
Hillesheim|RP|356|50292|6670|32|
Neuburg|BY|243|47771|10356|32|n
Vollersode|NI|260|53333|8917|32|
Wangen|BW|114|48729|9612|32|
Staig|BW|2|48300|9991|32|
Bad Salzschlirf|HE|100|50624|9508|32|
Altstadt|MV|313|53628|11416|32|t
Saara|TH|3|50933|12421|31|
Zingst|MV|355|54436|12689|31|
Teuchern|ST|42|51121|12024|31|
Rieste|NI|256|52483|8017|31|
Moos|BW|159|47724|8935|31|
Lauterbach/Schwarzwald|BW|297|48230|8342|31|n
Braubach|RP|284|50274|7645|31|
Mundelsheim|BW|191|49001|9208|31|
Geroldsgrün|BY|140|50333|11600|31|
Herleshausen|HE|366|51006|10167|31|
Alteglofsheim|BY|275|48917|12200|31|
Pfaffroda|SN|383|50861|12515|31|n
Pürgen|BY|180|48025|10922|31|
Sexau|BW|78|48102|7908|31|
Weilheim|BW|358|47667|8233|31|
Eichstetten am Kaiserstuhl|BW|39|48094|7742|31|
Wusterwitz|BB|269|52367|12385|31|
Gondelsheim|BW|149|49059|8658|31|
Andechs|BY|324|47975|11183|31|
Sand am Main|BY|127|49986|10586|31|
Bolheim|BW|130|48631|10150|31|n
Ascheberg|SH|167|54150|10346|31|
Elstra|SN|23|51222|14132|31|
Ohlsbach|BW|255|48432|7994|31|
Surberg|BY|338|47867|12700|31|
Jesewitz|SN|238|51423|12563|31|
Krölpa|TH|299|50677|11538|31|
Mönchweiler|BW|311|48100|8422|31|
Hodenhagen|NI|128|52765|9595|31|
Bischweier|BW|271|48838|8284|31|
Waischenfeld|BY|24|49846|11348|31|
Nentershausen|HE|135|51017|9933|31|
Ferdinandshof|MV|354|53661|13887|31|
Heiligkreuzsteinach|BW|285|49483|8795|31|
Dommitzsch|SN|238|51641|12879|31|
Essenheim|RP|204|49931|8156|31|
Hasselfelde|ST|125|51690|10854|31|
Schwalmtal|HE|352|50683|9217|31|
Euerbach|BY|312|50062|10137|31|
Wiesenbach|BW|285|49361|8804|31|
Gaienhofen|BW|159|47683|8983|31|
Höckendorf|SN|23|51224|13909|31|n
Ebeleben|TH|176|51283|10730|31|
Sollstedt|TH|347|51310|10488|31|n
Allstedt|ST|206|51404|11387|31|
Urbar|RP|208|50383|7633|31|
Brietlingen|NI|197|53333|10450|31|
Dassendorf|SH|163|53495|10360|31|
Glauburg|HE|370|50317|9000|31|
Wesselburen|SH|161|54212|8924|31|
Neuenmarkt|BY|174|50092|11580|31|
Wernshausen|TH|307|50724|10351|31|
Brüel|MV|193|53737|11715|31|
Erolzheim|BW|29|48090|10073|31|
Herbsleben|TH|347|51117|10833|31|
Bodnegg|BW|272|47710|9688|31|
Ilfeld|TH|237|51576|10785|31|
Zöblitz|SN|86|50659|13230|31|
Dieskau|ST|300|51436|12040|31|
Merching|BY|1|48246|10985|31|
Dietersburg|BY|296|48492|12925|31|
Kritzmow|MV|292|54052|12053|31|
Wegeleben|ST|125|51884|11174|31|
Grub|BY|378|50103|11929|31|n
Stimpfach|BW|314|49061|10093|31|
Buchbach|BY|221|48312|12273|31|
Demitz-Thumitz|SN|23|51142|14247|31|
Oberwesel|RP|282|50108|7725|31|
Waldenburg|BW|141|49185|9640|31|
Langenhorn|SH|164|54667|8917|31|
Marquartstein|BY|338|47759|12462|31|
Burgberg im Allgäu|BY|243|47537|10289|31|
Bühlertann|BW|314|49042|9909|31|
Weichs|BY|55|48383|11417|31|
Probstzella|TH|301|50533|11383|31|
Rackwitz|SN|238|51433|12383|31|
Eslarn|BY|233|49583|12522|31|
Kelbra|ST|206|51435|11041|31|
Wellendingen|BW|297|48147|8704|31|
Duingen|NI|137|52004|9696|31|
Großpostwitz/Oberlausitz|SN|23|51121|14441|31|
Rudelzhausen|BY|96|48600|11767|31|
Weißenbrunn|BY|173|50200|11350|31|
Wischhafen|NI|323|53783|9317|31|
Asendorf|NI|62|52772|9005|31|
Katharinenberg|TH|347|51181|10261|31|
Lehrberg|BY|12|49346|10511|31|
Kefenrod|HE|370|50345|9211|31|
Wallenfels|BY|173|50268|11471|31|
Putlitz|BB|270|53249|12042|31|
Schweina|TH|360|50825|10338|30|
Holm|SH|166|53617|9667|30|
Reinhardtsgrimma|SN|332|50893|13755|30|
Bergatreute|BW|272|47850|9750|30|
Boxberg/Oberlausitz|SN|115|51404|14576|30|
Orsingen-Nenzingen|BW|159|47843|8959|30|
Hollenstedt|NI|124|53367|9717|30|
Röblingen am See|ST|206|51459|11682|30|
Mecklenburg|MV|239|53843|11463|30|n
Bodolz|BY|189|47567|9667|30|
Wustrow|NI|196|52924|11128|30|
Trippstadt|RP|148|49359|7775|30|
Sankt Goar|RP|282|50149|7707|30|
Themar|TH|136|50505|10615|30|
Dirmstein|RP|16|49563|8245|30|
Stephansposching|BY|59|48817|12800|30|
Irschenberg|BY|214|47833|11917|30|
Bad Schandau|SN|332|50917|14155|30|
Grünkraut|BW|272|47744|9656|30|
Ellefeld|SN|353|50484|12389|30|
Mitwitz|BY|173|50251|11208|30|
Hanerau-Hademarschen|SH|168|54133|9417|30|
Ruderting|BY|263|48650|13417|30|
Romrod|HE|352|50713|9220|30|
Rietschen|SN|115|51400|14783|30|
Löwenstein|BW|131|49096|9380|30|
Altdöbern|BB|247|51650|14033|30|
Gimbsheim|RP|7|49778|8375|30|
Karlshagen|MV|354|54111|13832|30|
Garding|SH|164|54331|8781|30|
Harthausen|RP|286|49294|8345|30|
Hohburg|SN|184|51412|12805|30|
Buxheim|BY|348|48000|10133|30|
Lichtenberg/Erzgebirge|SN|217|50835|13425|30|
Oppach|SN|115|51067|14500|30|
Schkopau|ST|300|51392|11952|30|
Neudietendorf|TH|110|50912|10914|30|
Pfatter|BY|275|48963|12382|30|
Walheim|BW|191|49014|9151|30|
Burgbernheim|BY|232|49451|10324|30|
Bad Teinach-Zavelstein|BW|45|48690|8693|30|
Mommenheim|RP|204|49880|8265|30|
Brotterode|TH|307|50824|10444|30|
Büddenstedt|NI|132|52170|11019|30|
Hettenleidelheim|RP|16|49536|8074|30|
Mohlsdorf|TH|112|50670|12265|30|
Ziemetshausen|BY|117|48292|10535|30|
Altenglan|RP|175|49550|7467|30|
Zabeltitz|SN|210|51352|13505|30|
Erkheim|BY|348|48037|10336|30|
Lütjensee|SH|172|53650|10367|30|
Dorndorf|TH|360|50835|10089|30|
Vogtareuth|BY|291|47947|12181|30|
Heßheim|RP|286|49546|8308|30|
Hochdorf-Assenheim|RP|286|49419|8282|30|
Mylau|SN|353|50619|12265|30|
Münchweiler an der Rodalbe|RP|335|49218|7703|30|n
Aidenbach|BY|263|48570|13090|30|
Pampow|MV|292|53755|12608|30|n
Kalchreuth|BY|85|49558|11134|30|
Oberriexingen|BW|191|48926|9027|30|
Gaißach|BY|19|47750|11583|30|
Bad Sulza|TH|364|51089|11625|30|
Klein Nordende|SH|166|53722|9654|30|
Aystetten|BY|14|48406|10777|30|
Hirzenhain|HE|370|50400|9133|30|
Untermünkheim|BW|314|49152|9734|30|
Bingen|BW|316|48111|9272|30|
Lambrechtshagen|MV|292|54102|12016|30|
Neuler|BW|258|48928|10069|30|
Rhens|RP|208|50281|7618|30|
Bippen|NI|256|52583|7733|30|
Brehna|ST|11|51558|12213|30|
Königstein/Sächsische Schweiz|SN|332|50916|14072|30|
Schirgiswalde|SN|23|51076|14428|30|
Gailingen am Hochrhein|BW|159|47697|8756|30|
Bad Peterstal-Griesbach|BW|255|48433|8217|30|
Elfershausen|BY|17|50147|9962|30|
Frasdorf|BY|291|47804|12285|30|
Unterwellenborn|TH|301|50650|11433|30|
Kaisersesch|RP|51|50232|7139|30|
Burkau|SN|23|51176|14173|30|
Durlangen|BW|258|48856|9796|30|
Hörnsheim|HE|107|50518|8630|30|n
Gleichamberg|TH|136|50371|10598|29|
Tinnum|SH|164|54899|8335|29|n
Landesbergen|NI|236|52556|9125|29|
Schwegenheim|RP|106|49270|8329|29|
Wrestedt|NI|344|52904|10575|29|
Adenau|RP|0|50382|6933|29|
Schlieben|BB|76|51724|13383|29|
Uffing am Staffelsee|BY|103|47714|11150|29|
Parkstetten|BY|328|48917|12600|29|
Hargesheim|RP|18|49862|7829|29|
Körle|HE|309|51167|9517|29|
Escheburg|SH|163|53467|10317|29|
Ostritz|SN|115|51014|14931|29|
Apensen|NI|323|53433|9617|29|
Ried|BY|1|48477|11261|29|n
Unterneukirchen|BY|6|48167|12617|29|
Hemmingstedt|SH|161|54150|9067|29|
Lorup|NI|79|52925|7643|29|
Zell unter Aichelberg|BW|114|48649|9571|29|
Bebelhof|NI|38|52243|10541|29|t
Rieden|BY|9|49324|11942|29|
Kaulsdorf|TH|301|50617|11433|29|
Kirchanschöring|BY|338|47953|12834|29|
Wintersdorf|TH|3|51053|12354|29|
Fintel|NI|294|53172|9670|29|
Neuhaus an der Pegnitz|BY|242|49628|11551|29|
Mengersgereuth-Hämmern|TH|319|50397|11116|29|n
Nortrup|NI|256|52615|7861|29|
Perlesreut|BY|98|48782|13438|29|
Oberelsbach|BY|290|50441|10117|29|
Obermichelbach|BY|102|49531|10909|29|
Speicher|RP|75|49933|6633|29|
Valley|BY|214|47893|11779|29|
Frauenau|BY|274|48989|13301|29|
Großbreitenbach|TH|144|50583|11010|29|
Hattenhofen|BW|114|48666|9575|29|
Hirrlingen|BW|342|48412|8887|29|
Arpke|NI|276|52386|10100|29|n
Luftkurort Arendsee|ST|5|52881|11486|29|n
Teisnach|BY|274|49041|12988|29|
Inzigkofen|BW|316|48070|9180|29|
Camburg|TH|298|51055|11710|29|
Neuhardenberg|BB|218|52596|14238|29|
Eiselfing|BY|291|48041|12243|29|
Blender|NI|350|52917|9133|29|
Münster-Sarmsheim|RP|204|49943|7894|29|
Kamsdorf|TH|301|50643|11454|29|
Mantel|BY|233|49654|12041|29|
Schleife|SN|115|51533|14533|29|
Broderstorf|MV|292|54081|12264|29|
Mamming|BY|64|48652|12608|29|
Roßbach|BY|296|48583|12950|29|
Tribsees|MV|355|54096|12757|29|
Bad Wilsnack|BB|270|52956|11949|29|
Boffzen|NI|142|51751|9398|29|
Bayerisch Gmain|BY|25|47717|12900|29|
Münchsmünster|BY|265|48767|11683|29|
Steinach|BY|328|48954|12607|29|
Lemförde|NI|62|52466|8376|29|
Mulda/Sachsen|SN|217|50808|13415|29|
Zschornewitz|ST|373|51716|12400|29|
Kollnburg|BY|274|49047|12861|29|
Feilitzsch|BY|140|50367|11933|29|
Gremberghoven|NW|289|50902|7061|29|n
Kubschütz|SN|23|51167|14500|29|
Waigolshausen|BY|312|49964|10120|29|
Wittenförden|MV|193|53629|11330|29|
Rüningen|NI|304|52221|10504|29|t
Niederdorfelden|HE|199|50194|8800|29|
Beindersheim|RP|286|49561|8319|29|
Königsdorf|BY|19|47816|11481|29|
Mauerstetten|BY|259|47894|10671|29|
Oberreichenbach|BW|45|48733|8667|29|
Großhartmannsdorf|SN|217|50800|13333|29|
Tussenhausen|BY|348|48102|10561|29|
Waldburg|BW|272|47757|9713|29|
Jetzendorf|BY|265|48433|11417|29|
Löcknitz|MV|193|53287|11781|29|n
Bargfeld-Stegen|SH|172|53768|10188|29|
Steinmauern|BW|271|48901|8197|29|
Wankendorf|SH|167|54112|10206|29|
Morsum|NI|350|52954|9080|29|
Heiligenberg|BW|33|47821|9313|29|
Wolframs-Eschenbach|BY|12|49227|10728|29|
Haag an der Amper|BY|96|48458|11828|29|
Schkölen|TH|298|51042|11821|29|
Uehlfeld|BY|232|49671|10720|29|
Aschau am Inn|BY|221|48198|12350|29|
Eibelstadt|BY|380|49724|10000|29|
Malterdingen|BW|78|48157|7786|29|
Elze|NI|128|52582|9735|29|n
Oberried|BW|39|47933|7950|29|
Rödersheim-Gronau|RP|286|49430|8261|29|
Hahnstätten|RP|284|50300|8067|29|
Zemmer|RP|340|49900|6700|29|
Marzling|BY|96|48409|11794|28|
Straßlach-Dingharting|BY|223|48005|11514|28|
Fahrenbach|BW|226|49431|9151|28|
Merkendorf|BY|12|49204|10704|28|
Schwarzach|BY|328|48916|12811|28|
Wurmberg|BW|81|48867|8817|28|
Rehna|MV|239|53779|11049|28|
Bamenohl|NW|254|51165|7984|28|n
Döbernitz|SN|238|51512|12348|28|
Kallmünz|BY|275|49161|11960|28|
Unterkirnach|BW|311|48080|8366|28|
Fichtenberg|BW|314|48986|9712|28|
Babensham|BY|291|48083|12267|28|
Rastenberg|TH|333|51175|11420|28|
Röttenbach|BY|295|49150|11033|28|
Sandberg|BY|290|50348|10008|28|
Eime|NI|137|52074|9721|28|
Westerheim|BW|2|48515|9624|28|
Meisenheim|RP|18|49707|7668|28|
Gerbstedt|ST|206|51633|11627|28|
Lam|BY|47|49197|13050|28|
Schopfloch|BY|12|49119|10308|28|
Wattenbek|SH|168|54167|10050|28|
Schmidgaden|BY|310|49423|12092|28|
Siershahn|RP|369|50486|7780|28|
Steinheim|BY|348|48015|10161|28|n
Wehringen|BY|14|48250|10800|28|
Ziesar|BB|269|52266|12290|28|
Deckenpfronn|BW|43|48651|8824|28|
Fichtenwalde|BB|269|52280|12884|28|n
Pommersfelden|BY|21|49767|10817|28|
Flintsbach|BY|291|47726|12124|28|
Tuningen|BW|311|48033|8600|28|
Martfeld|NI|62|52876|9061|28|
Seeshaupt|BY|362|47825|11302|28|
Hammah|NI|323|53617|9367|28|
Sagard|MV|355|54526|13554|28|
Admannshagen-Bargeshagen|MV|292|54130|11999|28|
Hülben|BW|280|48520|9408|28|
Pöhl|SN|353|50393|12329|28|n
Ettringen|RP|208|50350|7217|28|
Großenaspe|SH|170|53983|9967|28|
Newel|RP|340|49812|6583|28|
Betzigau|BY|243|47733|10383|28|
Schillingsfürst|BY|12|49288|10263|28|
Partenstein|BY|200|50042|9520|28|
Espenhain|SN|184|51189|12479|28|
Greppin|ST|11|51647|12301|28|
Langensendelbach|BY|91|49640|11071|28|
Oldendorf|NI|323|53583|9250|28|
Queidersbach|RP|148|49367|7633|28|
Herrnhut|SN|115|51016|14744|28|
Großenwiehe|SH|169|54700|9250|28|
Seeg|BY|259|47650|10600|28|
Weihenzell|BY|12|49350|10617|28|
Masserberg|TH|136|50520|10971|28|
Steingaden|BY|362|47700|10867|28|
Klostermansfeld|ST|206|51583|11500|28|
Schwepnitz|SN|23|51328|13958|28|
Kalbe (Milde)|ST|5|52657|11385|28|
Börger|NI|79|52912|7536|28|
Friesack|BB|126|52738|12580|28|
Kieselbronn|BW|81|48933|8750|28|
Golßen|BB|56|51972|13601|28|
Sibbesse|NI|137|52050|9900|28|
Eggstätt|BY|291|47927|12379|28|
Obrigheim|RP|16|49592|8205|28|
Mönsheim|BW|81|48867|8867|28|
Bärenstein|SN|86|50500|13027|28|
Engelsberg|BY|338|48116|12543|28|
Haste|NI|306|52381|9393|28|
Sternenfels|BW|81|49051|8851|27|
Bockelwitz|SN|217|51199|12956|27|
Hoogstede|NI|111|52583|6950|27|
Gerwisch|ST|147|52177|11740|27|
Niederzissen|RP|0|50459|7218|27|
Lägerdorf|SH|171|53883|9583|27|
Bassenheim|RP|208|50358|7460|27|
Wald|BY|47|49150|12350|27|
Alsleben (Saale)|ST|305|51702|11676|27|
Elmstein|RP|16|49367|7933|27|
Vörstetten|BW|78|48067|7850|27|
Faulbach|BY|215|49785|9444|27|
Schwallungen|TH|307|50693|10357|27|
Südstadt|NI|38|52234|10558|27|n
Kottenheim|RP|208|50350|7250|27|
Volkertshausen|BW|159|47817|8867|27|
Effeltrich|BY|91|49659|11093|27|
Arrach|BY|47|49192|12994|27|
Hohenlinden|BY|72|48156|11995|27|
Siersdorf|NW|330|50898|6227|27|n
Nordhastedt|SH|161|54167|9183|27|
Cleebronn|BW|131|49045|9037|27|
Oberwolfach|BW|255|48317|8217|27|
Aichstetten|BW|272|47893|10078|27|
Mochau|SN|217|51133|13183|27|
Eichenbühl|BY|215|49706|9329|27|
Baierbrunn|BY|223|48020|11487|27|
Straßberg|BW|381|48178|9091|27|
Halfing|BY|291|47952|12275|27|
Mauern|BY|96|48517|11900|27|
Haundorf|BY|365|49176|10771|27|
Herrischried|BW|358|47667|8000|27|
Hoppstädten-Weiersbach|RP|31|49617|7200|27|
Struppen|SN|332|50933|14017|27|
Offenau|BW|131|49246|9161|27|
Ebringen|BW|39|47958|7776|27|
Gröbzig|ST|11|51682|11874|27|
Unterthingau|BY|259|47772|10504|27|
Weißenborn|SN|383|50740|12470|27|t
Oberschneiding|BY|328|48796|12642|27|
Aresing|BY|221|48277|12605|27|n
Steinhagen|MV|355|54226|12989|27|
Veltenhof|NI|38|52308|10489|27|t
Benshausen|TH|307|50650|10600|27|
Schlettau|SN|86|50559|12953|27|
Simmozheim|BW|45|48751|8811|27|
Judenbach|TH|319|50396|11221|27|
Pleystein|BY|233|49649|12406|27|
Groß Twülpstedt|NI|132|52374|10919|27|
Grebenau|HE|352|50742|9473|27|
Kodersdorf|SN|115|51243|14893|27|
Lindenberg|NI|38|52246|10562|27|t
Thüngersheim|BY|380|49878|9849|27|
Köditz|BY|140|50333|11850|27|
Schönsee|BY|310|49510|12548|27|
Weisenbach|BW|271|48728|8354|27|
Unterpleichfeld|BY|380|49869|10044|27|
Sulzburg|BW|39|47841|7708|27|
Derenburg|ST|125|51871|10910|27|
Riede|NI|350|52967|8950|27|
Neuenkirchen-Vörden|NI|349|52510|8064|27|
Soyen|BY|291|48108|12210|27|
Weiler|RP|204|49957|7865|27|
Lieskau|ST|300|51504|11862|27|
Selters|RP|369|50532|7756|27|
Kriebstein|SN|217|51050|13017|27|
Burgsinn|BY|200|50150|9651|27|
Kammerstein|BY|295|49293|10973|27|
Wald|BW|316|47933|9167|27|
Wimsheim|BW|81|48850|8833|27|
Kastl|BY|9|49370|11683|27|
Dreierwalde|NW|325|52332|7503|27|n
Stadtlengsfeld|TH|360|50783|10129|26|
Erligheim|BW|191|49022|9097|26|
Loffenau|BW|271|48772|8385|26|
Naundorf|SN|238|51257|13108|26|
Oberbiel|HE|178|50553|8428|26|t
Hatzenbühl|RP|106|49111|8245|26|
Alsheim|RP|7|49768|8340|26|
Hillscheid|RP|369|50406|7699|26|
Nebra|ST|42|51288|11578|26|
Bastheim|BY|290|50401|10204|26|
Hornburg|NI|375|52031|10605|26|
Prackenbach|BY|274|49095|12826|26|
Detern|NI|183|53209|7674|26|
Klein Offenseth-Sparrieshoop|SH|166|53798|9686|26|
Teichwolframsdorf|TH|112|50721|12247|26|
Poppenhausen|HE|100|50488|9868|26|
Bokel|NI|54|53393|8768|26|
Hoym|ST|305|51783|11312|26|
Lengerich|NI|79|52554|7532|26|
Obernzenn|BY|232|49452|10467|26|
Birken-Honigsessen|RP|4|50817|7733|26|
Gägelow|MV|193|53686|11896|26|n
Heist|SH|166|53650|9650|26|
Lobstädt|SN|184|51134|12449|26|
Apelern|NI|306|52290|9336|26|
Dürrwangen|BY|12|49108|10385|26|
Rengsdorf|RP|235|50500|7500|26|
Chamerau|BY|47|49200|12750|26|
Grasleben|NI|132|52306|11015|26|
Beilrode|SN|238|51567|13067|26|
Dummerstorf|MV|292|54015|12228|26|
Wieren|NI|344|52885|10659|26|
Lenzen (Elbe)|BB|270|53092|11474|26|
Hillerse|NI|240|51686|9950|26|n
Binzen|BW|194|47633|7617|26|
Suhlendorf|NI|344|52933|10767|26|
Frickingen|BW|33|47814|9274|26|
Pilsach|BY|229|49321|11503|26|
Creuzburg|TH|360|51053|10248|26|
Berkheim|BW|29|48043|10082|26|
Rosenberg|BW|258|49019|10030|26|
Jesberg|HE|309|51000|9150|26|
Pappelberg|NI|38|52285|10574|26|t
Weißensberg|BY|189|47581|9726|26|
Brohl-Lützing|RP|0|50483|7329|26|
Marktl|BY|6|48255|12845|26|
Weyhausen|NI|108|52462|10717|26|
Neschwitz|SN|23|51271|14329|26|
Kirchdorf an der Amper|BY|96|48459|11654|26|
Wackernheim|RP|204|49974|8117|26|
Kastl|BY|6|48200|12700|26|
Roitzsch|ST|11|51575|12263|26|
Föhren|RP|340|49859|6765|26|
Georgenthal|TH|110|50832|10663|26|
Rietheim-Weilheim|BW|341|48017|8767|26|
Lengdorf|BY|82|48257|12050|26|
Merdingen|BW|39|48017|7683|26|
Regnitzlosau|BY|140|50300|12050|26|
Armsheim|RP|7|49810|8057|26|
List|SH|164|55019|8431|26|
Rain|BY|328|48905|12469|26|
Roggenburg|BY|227|48276|10231|26|
Sigmarszell|BY|189|47583|9767|26|
Großheirath|BY|50|50176|10950|26|
Kemmern|BY|21|49955|10878|26|
Elster/Elbe|ST|373|51830|12824|26|
Gartz (Oder)|BB|343|53208|14392|26|
Kaisersbach|BW|278|48930|9639|26|
Lautertal|HE|352|50583|9283|26|
Möser|ST|147|52214|11793|26|
Großerlach|BW|278|49054|9514|26|
Erpel|RP|235|50583|7233|26|
Sengenthal|BY|229|49233|11467|26|
Ingoldingen|BW|29|48026|9742|26|
Hinterzarten|BW|39|47903|8107|26|
Kremperheide|SH|171|53887|9478|26|
Leimersheim|RP|106|49124|8345|26|
Monsheim|RP|7|49637|8212|26|
Stammbach|BY|140|50146|11691|26|
Buttstädt|TH|333|51122|11417|26|
Eggebek|SH|169|54617|9367|26|
Oßling|SN|23|51360|14166|26|
Scheer|BW|316|48073|9295|26|
Flonheim|RP|7|49785|8040|26|
Bertsdorf-Hörnitz|SN|115|50886|14737|26|
Kemberg|ST|373|51772|12632|26|
Söchtenau|BY|291|47931|12230|26|
Neukirch|BW|33|47657|9703|26|
Inzlingen|BW|194|47588|7691|26|
Freihung|BY|9|49621|11908|26|
Chorin|BB|22|52902|13872|26|
Dürmentingen|BW|29|48117|9533|26|
Taura|SN|217|50917|12850|26|
Menslage|NI|256|52683|7817|26|
Kirschau|SN|23|51093|14428|26|
Welschbillig|RP|340|49850|6567|26|
Haarbach|BY|263|48500|13150|26|
Grünhain|SN|86|50580|12807|26|
Kasendorf|BY|174|50037|11352|26|
Seiffen/Erzgebirge|SN|86|50650|13450|26|
Bockau|SN|86|50542|12686|25|
Geldersheim|BY|312|50043|10156|25|
Hardt|BW|297|48183|8417|25|
Moosbach|BY|233|49589|12410|25|
Wriedel|NI|344|53031|10298|25|
Bernsdorf|SN|383|50767|12667|25|
Kurort Oberwiesenthal|SN|86|50419|12968|25|n
Geraberg|TH|144|50716|10837|25|
Nußdorf am Inn|BY|291|47742|12156|25|
Gatersleben|ST|305|51822|11287|25|
Heidenheim|BY|365|49017|10744|25|
Schluchsee|BW|39|47817|8183|25|
Attenkirchen|BY|96|48505|11760|25|
Cavertitz|SN|238|51383|13133|25|
Reit im Winkl|BY|338|47677|12471|25|
Tröstau|BY|378|50017|11950|25|
Gützkow|MV|209|53724|13107|25|n
Waldbrunn|BY|380|49759|9804|25|
Jübek|SH|169|54557|9398|25|
Reischach|BY|6|48291|12726|25|
Tellingstedt|SH|161|54217|9283|25|
Aitrach|BW|272|47933|10083|25|
Helmstadt|BY|380|49762|9708|25|
Memmingerberg|BY|348|47988|10223|25|
Hinterschmiding|BY|98|48823|13604|25|
Drebach|SN|86|50676|13016|25|
Marxheim|BY|65|48742|10945|25|
Ostseebad Boltenhagen|MV|239|53988|11202|25|
Eschelbronn|BW|285|49319|8865|25|
Samerberg|BY|291|47776|12191|25|
Schopfloch|BW|97|48455|8551|25|
Langendorf|ST|42|51180|11961|25|
Mauth|BY|98|48890|13585|25|
Teistungen|TH|73|51467|10267|25|
Kirchheim in Schwaben|BY|348|48175|10475|25|
Hohenleipisch|BB|76|51500|13550|25|
Rieseby|SH|168|54541|9817|25|
Wiesent|BY|275|49017|12383|25|
Berumbur|NI|15|53600|7317|25|
Flachslanden|BY|12|49398|10513|25|
Eitelborn|RP|369|50378|7723|25|
Möttingen|BY|65|48809|10590|25|
Oberharmersbach|BW|255|48374|8125|25|
Oberhausen|BY|228|48722|11112|25|
Lunestedt|NI|54|53436|8752|25|
Schwabenheim an der Selz|RP|204|49929|8095|25|
Schorndorf|BY|47|49160|12593|25|
Kenn|RP|340|49800|6717|25|
Bentwisch|MV|292|54115|12205|25|
Neuburg am Rhein|RP|106|48989|8247|25|
Friedrichstadt|SH|164|54376|9087|25|
Schönwald im Schwarzwald|BW|311|48106|8204|25|
Kist|BY|380|49743|9844|25|
Sellin|MV|239|53885|11608|25|n
Oderberg|BB|22|52866|14045|25|
Iggingen|BW|258|48832|9879|25|
Watenbüttel|NI|108|52306|10466|25|n
Berg|BY|140|50375|11778|25|
Schwarme|NI|62|52900|9017|25|
Klein Wanzleben|ST|44|52070|11366|25|
Kölln-Reisiek|SH|166|53758|9698|25|
Ostelsheim|BW|45|48726|8848|25|
Sasbachwalden|BW|255|48617|8133|25|
Walsdorf|BY|21|49867|10783|25|
Dernbach (Westerwald)|RP|369|50456|7790|25|
Salzmünde|ST|300|51527|11826|25|
Steinwenden|RP|148|49457|7527|25|
Niederfrohna|SN|383|50900|12717|25|
Beckdorf|NI|323|53417|9617|25|
Penzlin|MV|209|53504|13084|25|
Salching|BY|328|48810|12570|25|
Denkingen|BW|341|48111|8738|25|
Mönchberg|BY|215|49793|9269|25|
Schuby|SH|169|54517|9483|25|
Pfaffenweiler|BW|39|47933|7750|25|
Iffeldorf|BY|362|47767|11317|25|
Schönwalde am Bungsberg|SH|165|54183|10750|25|
Hochkirch|SN|23|51149|14571|25|
Schönau im Schwarzwald|BW|194|47786|7894|25|
Undenheim|RP|204|49838|8219|25|
Ebermannsdorf|BY|9|49394|11936|25|
Schenefeld|SH|171|54050|9483|25|
Dömitz|MV|193|53141|11250|25|
Kindsbach|RP|148|49417|7617|25|
Leutenberg|TH|301|50564|11456|25|
Dentlein am Forst|BY|12|49148|10423|25|
Brieskow-Finkenheerd|BB|249|52254|14573|25|
Laucha|ST|42|51224|11680|25|
Haiming|BY|6|48217|12900|25|
Tettau|BY|173|50470|11259|25|
Rothenberg|HE|248|49499|8919|25|
Burghaslach|BY|232|49733|10601|25|
Kossa|SN|238|51617|12682|25|
Papendorf|MV|292|54035|12133|25|
Unlingen|BW|29|48167|9522|25|
Meyenburg|BB|343|53045|14237|25|n
Gerhardshofen|BY|232|49631|10691|25|
Sankt Peter|BW|39|48015|8033|25|
Uder|TH|73|51362|10072|25|
Beimerstetten|BW|2|48483|9983|25|
Handeloh|NI|124|53246|9839|25|
Sankt Sebastian|RP|208|50411|7562|25|
Ortrand|BB|247|51375|13760|25|
Sulzemoos|BY|55|48291|11264|25|
Wrist|SH|171|53933|9767|25|
Lalendorf|MV|292|53758|12390|25|
Rechenberg-Bienenmühle|SN|217|50738|13535|25|
Steimbke|NI|236|52655|9391|25|
Großmaischeid|RP|235|50500|7633|25|
Epfenbach|BW|285|49339|8908|25|
Sauldorf|BW|316|47944|9108|25|
Wildpoldsried|BY|243|47767|10400|25|
Ohorn|SN|23|51172|14047|25|
Pretzfeld|BY|91|49754|11174|24|
Embsen|NI|197|53176|10346|24|
Göggingen|BW|258|48861|9884|24|
Langenpreising|BY|82|48426|11972|24|
Ottrau|HE|309|50806|9386|24|
Menteroda|TH|347|51308|10563|24|
Benndorf|ST|206|51570|11493|24|
Sontheim|BY|348|48007|10355|24|
Adelheidsdorf|NI|46|52564|10060|24|
Irxleben|ST|44|52167|11481|24|
Neusalza-Spremberg|SN|115|51040|14536|24|
Großlehna|SN|184|51307|12172|24|
Neumühle|MV|193|53632|11371|24|t
Griesstätt|BY|291|47994|12177|24|
Walkenried|NI|116|51583|10617|24|
Schechingen|BW|258|48873|9917|24|
Rövershagen|MV|292|54177|12243|24|
Großenehrich|TH|176|51248|10835|24|
Kutzenhausen|BY|14|48342|10695|24|
Dieblich|RP|208|50314|7472|24|
Schmidmühlen|BY|9|49269|11924|24|
Bad Tennstedt|TH|347|51154|10839|24|
Weihmichl|BY|181|48600|12050|24|
Höchenschwand|BW|358|47733|8167|24|
Rethem (Aller)|NI|128|52786|9379|24|
Königswalde|SN|86|50550|13050|24|
Huglfing|BY|362|47767|11167|24|
Oldisleben|TH|176|51310|11171|24|
Nußdorf|BY|338|47906|12596|24|
Weiding|BY|47|49263|12763|24|
Jagstzell|BW|258|49030|10098|24|
Johanniskirchen|BY|296|48533|12950|24|
Kirchzell|BY|215|49618|9178|24|
Loburg|ST|147|52115|12078|24|
Waidhaus|BY|233|49642|12495|24|
Brüsewitz|MV|239|53676|11244|24|
Dörzbach|BW|141|49384|9707|24|
Seebad Bansin|MV|354|53971|14142|24|n
Falkenberg|BB|218|52805|13958|24|
Denklingen|BY|180|47917|10850|24|
Hochstadt|RP|334|49248|8209|24|
Gröbers|ST|300|51430|12116|24|
Bachhagel|BY|63|48632|10320|24|
Horgau|BY|14|48395|10683|24|
Ottenbach|BW|114|48736|9748|24|
Schwörstadt|BW|194|47593|7878|24|
Seebach|TH|347|51165|10514|24|n
Brachbach|RP|4|50817|7933|24|
Thurmansbang|BY|98|48766|13316|24|
Ittlingen|BW|131|49191|8931|24|
Winningen|RP|208|50317|7517|24|
Gottenheim|BW|39|48050|7733|24|
Bothel|NI|294|53067|9500|24|
Bretzenheim|RP|18|49878|7896|24|
Gyhum|NI|294|53217|9317|24|
Fahrdorf|SH|169|54500|9600|24|
Kulmain|BY|337|49900|11900|24|
Egestorf|NI|124|53193|10063|24|
Weitefeld|RP|4|50725|7928|24|
Langenaltheim|BY|365|48893|10931|24|
Alveslohe|SH|170|53783|9917|24|
Clenze|NI|196|52937|10958|24|
Hötensleben|ST|44|52120|11022|24|
Vilgertshofen|BY|180|47950|10917|24|
Niederviehbach|BY|64|48617|12383|24|
Schapen|NI|79|52400|7567|24|
Weferlingen|ST|44|52312|11058|24|
Biere|ST|305|51974|11654|24|
Lechbruck|BY|259|47702|10795|24|
Krempe|SH|171|53837|9488|24|
Kürnbach|BW|149|49078|8846|24|
Egglham|BY|296|48529|13054|24|
Friedrichskoog|SH|161|54017|8917|24|
Gaiberg|BW|285|49366|8750|24|
Heyerode|TH|347|51164|10320|24|
Fußgönheim|RP|286|49461|8292|24|
Friedewald|HE|135|50883|9867|24|
Kirchham|BY|263|48346|13267|24|
Schwanebeck|ST|125|51968|11124|24|
Nahe|SH|170|53800|10133|24|
Jengen|BY|259|47999|10726|24|
Klingenmünster|RP|334|49141|8019|24|
Neuschönau|BY|98|48884|13476|24|
Pfaffenhausen|BY|348|48119|10455|24|
Bilshausen|NI|116|51630|10159|24|
Wangels|SH|165|54267|10767|24|
Grainet|BY|98|48800|13650|24|
Obertaufkirchen|BY|221|48260|12279|24|
Berglern|BY|82|48384|11930|24|
Wertach|BY|243|47603|10410|24|
Brücken|RP|175|49432|7360|24|
Lutter am Barenberge|NI|109|51989|10269|24|
Neckargerach|BW|226|49400|9067|24|
Wanna|NI|54|53742|8808|24|
Lindwedel|NI|128|52608|9687|24|
Heigenbrücken|BY|13|50028|9371|24|
Bad Kohlgrub|BY|103|47667|11050|24|
Hattstedt|SH|164|54533|9033|24|
Seehausen am Staffelsee|BY|103|47689|11185|24|
Unter-Abtsteinach|HE|26|49527|8787|24|n
Hördt|RP|106|49166|8326|24|
Bolanden|RP|66|49639|8012|24|
Geiselwind|BY|156|49774|10471|24|
Zschortau|SN|238|51479|12359|24|
Heringen/Helme|TH|237|51447|10876|24|
Hausen im Wiesental|BW|194|47681|7840|24|
Ronshausen|HE|135|50950|9850|24|
Rüdesheim|RP|18|49846|7814|24|
Osdorf|SH|168|54433|10017|24|
Pleiskirchen|BY|6|48307|12598|24|
Elxleben|TH|333|51050|10950|24|
Mitterfels|BY|328|48976|12678|24|
Postmünster|BY|296|48417|12900|24|
Auggen|BW|39|47783|7600|24|
Vilsheim|BY|181|48449|12107|24|
Mutzschen|SN|184|51262|12891|24|
Röslau|BY|378|50083|11983|24|
Irsch|RP|340|49726|6698|24|n
Neuensalz|SN|353|50500|12217|24|
Wörth an der Isar|BY|181|48623|12339|24|
Harsleben|ST|125|51867|11100|23|
Bad Grund (Harz)|NI|116|51810|10237|23|
Gehrde|NI|256|52577|8003|23|
Bann|RP|148|49383|7617|23|
Inchenhofen|BY|1|48513|11115|23|
Venusberg|SN|86|50699|13018|23|
Casekow|BB|343|53211|14208|23|
Sugenheim|BY|232|49603|10436|23|
Neustadt|NI|38|52268|10520|23|n
Schashagen|SH|165|54133|10883|23|
Osteel|NI|15|53544|7254|23|
Braunsbach|BW|314|49199|9791|23|
Erlenbach|BY|200|49979|9645|23|n
Rehling|BY|1|48483|10933|23|
Södel|HE|370|50394|8805|23|n
Warmensteinach|BY|24|49994|11779|23|
Großenseebach|BY|85|49632|10875|23|
Niederkirchen bei Deidesheim|RP|16|49415|8210|23|
Roßla|ST|206|51463|11076|23|
Pähl|BY|362|47900|11183|23|
Roxheim|RP|18|49864|7810|23|
Briesen|BB|249|52344|14278|23|n
Berghaupten|BW|255|48406|7987|23|
Buch am Ahorn|BW|201|49539|9556|23|n
Hollenbach|BY|1|48483|11067|23|
Mühlingen|BW|159|47917|9017|23|
Breklum|SH|164|54600|8983|23|
Obergurig|SN|23|51133|14405|23|
Wittislingen|BY|63|48619|10417|23|
Markt Wald|BY|348|48137|10582|23|
Miltach|BY|47|49162|12768|23|
Drachselsried|BY|274|49108|13012|23|
Ostseebad Sellin|MV|355|54378|13694|23|n
Scheibenberg|SN|86|50540|12912|23|
Rechlin|MV|209|53336|12725|23|
Lindberg|BY|274|49037|13254|23|
Neumagen-Dhron|RP|28|49856|6898|23|
Oberndorf am Lech|BY|65|48669|10868|23|
Mihla|TH|360|51076|10332|23|
Westerholt|NI|374|53600|7450|23|
Klosterlechfeld|BY|14|48156|10830|23|
Roggentin|MV|292|54071|12204|23|
Petting|BY|338|47912|12815|23|
Tannheim|BW|29|48000|10083|23|
Prittriching|BY|180|48201|10928|23|
Tawern|RP|340|49667|6517|23|
Großengottern|TH|347|51148|10562|23|
Lobbach|BW|285|49375|8889|23|
Bawinkel|NI|79|52600|7400|23|
Fell|RP|340|49767|6783|23|
Pfaffenhofen|BW|131|49064|8976|23|
Weilbach|BY|215|49668|9216|23|
Reinsfeld|RP|340|49683|6883|23|
Mühlau|SN|217|50900|12767|23|
Berngau|BY|229|49250|11400|23|
Brüssow|BB|343|53400|14125|23|
Dogern|BW|358|47610|8167|23|
Fladungen|BY|290|50520|10146|23|
Theilheim|BY|380|49754|10031|23|
Husum|NI|236|52567|9250|23|
Lupburg|BY|229|49155|11756|23|
Runding|BY|47|49215|12762|23|
Wartenberg|BE|27|52575|13516|23|t
Gaukönigshofen|BY|380|49633|10000|23|
Löbejün|ST|300|51635|11901|23|
Mieste|ST|5|52482|11206|23|
Freudental|BW|191|49010|9059|23|
Waldböckelheim|RP|18|49817|7717|23|
Altendiez|RP|284|50367|7983|23|
Lentföhrden|SH|170|53867|9883|23|
Niemegk|BB|269|52074|12690|23|
Treis-Karden|RP|51|50172|7302|23|
Veringenstadt|BW|316|48185|9211|23|
Dollbergen|NI|264|52407|10181|23|n
Glatten|BW|97|48442|8511|23|
Köfering|BY|275|48933|12200|23|
Britz|BB|22|52887|13811|23|
Osburg|RP|340|49717|6783|23|
Wolfersdorf|BY|96|48479|11710|23|
Bad Rippoldsau-Schapbach|BW|97|48429|8326|23|
Hohn|SH|168|54300|9500|23|
Prutting|BY|291|47893|12202|23|
Schafflund|SH|169|54758|9183|23|
Darlingerode|ST|125|51847|10731|23|
Zeltingen-Rachtig|RP|28|49950|7017|23|
Gachenbach|BY|228|48500|11233|23|
Eldingen|NI|46|52683|10333|23|
Kröv|RP|28|49983|7083|23|
Julbach|BY|296|48254|12958|23|
Eschenbach|BW|114|48653|9670|23|
Salmtal|RP|28|49933|6850|23|
Neundorf (Anhalt)|ST|305|51821|11575|23|
Wartmannsroth|BY|17|50167|9783|23|
Öpfingen|BW|2|48286|9803|23|
Neubrunn|BY|380|49731|9672|23|
Salz|BY|290|50308|10212|23|
Dehrn|HE|188|50420|8098|23|n
Leibertingen|BW|316|48043|9013|23|
Mespelbrunn|BY|13|49914|9292|23|
Bechhofen|RP|335|49350|7400|23|
Arzberg|SN|238|51529|13126|23|
Ellerstadt|RP|16|49462|8259|23|
Hanhofen|RP|286|49317|8341|23|
Kirchehrenbach|BY|91|49733|11150|23|
Kohlberg|BW|88|48558|9336|23|
Langlingen|NI|46|52556|10283|23|
Steinfeld|BY|200|49953|9669|23|
Breitenbrunn|BY|348|48133|10400|23|
Uebigau|BB|76|51594|13300|23|n
Nauort|RP|369|50467|7633|22|
Vögelsen|NI|197|53274|10354|22|
Seitingen-Oberflacht|BW|341|48017|8717|22|
Thiendorf|SN|210|51294|13741|22|
Heldrungen|TH|176|51302|11218|22|
Seedorf|SH|170|54050|10417|22|
Breitenworbis|TH|73|51413|10428|22|
Grafenhausen|BW|255|48284|7767|22|t
Oberdorla|TH|347|51166|10422|22|
Ockenheim|RP|204|49944|7971|22|
Reichenschwand|BY|242|49514|11373|22|
Edesheim|RP|334|49263|8135|22|
Mainbernheim|BY|156|49708|10219|22|
Lauterecken|RP|175|49650|7593|22|
Börßum|NI|375|52069|10584|22|
Zeilarn|BY|296|48300|12843|22|
Jerichow|ST|147|52500|12024|22|
Parkstein|BY|233|49729|12068|22|
Bad Eilsen|NI|306|52242|9098|22|
Gebesee|TH|333|51115|10934|22|
Rhaunen|RP|31|49864|7342|22|
Hohenthurm|ST|300|51518|12098|22|
Bad Brambach|SN|353|50217|12317|22|
Wang|BY|96|48496|11936|22|
Prisdorf|SH|166|53683|9750|22|
Rogätz|ST|44|52317|11767|22|
Zeiskam|RP|106|49233|8247|22|
Eilsleben|ST|44|52147|11210|22|
Timmerlah|NI|304|52239|10450|22|n
Unterreichenbach|BW|45|48825|8709|22|
Hermaringen|BW|130|48595|10261|22|
Pastetten|BY|82|48199|11944|22|
Sauensiek|NI|323|53383|9600|22|
Walldorf|TH|307|50617|10383|22|
Painten|BY|153|48997|11820|22|
Egling an der Paar|BY|180|48186|10977|22|
Fürstenberg|BW|159|47679|9155|22|t
Stamsried|BY|47|49268|12530|22|
Weidenbach|BY|12|49198|10645|22|
Ensdorf|BY|9|49341|11936|22|
Zell im Fichtelgebirge|BY|140|50135|11823|22|n
Kirchweidach|BY|6|48086|12645|22|
Nordendorf|BY|14|48595|10832|22|
Puschendorf|BY|102|49524|10832|22|
Wiedemar|SN|238|51467|12200|22|
Großkugel|ST|300|51417|12146|22|
Kerzenheim|RP|66|49576|8060|22|
Wanderup|SH|169|54683|9333|22|
Pemfling|BY|47|49267|12617|22|
Gornsdorf|SN|86|50700|12883|22|
Gruibingen|BW|114|48595|9644|22|
Wasserliesch|RP|340|49707|6539|22|
Hohnhorst|NI|306|52369|9372|22|
Selmsdorf|MV|239|53882|10860|22|
Opfenbach|BY|189|47633|9833|22|
Puderbach|RP|235|50600|7617|22|
Deinste|NI|323|53529|9444|22|
Wiehe|TH|176|51266|11413|22|
Benneckenstein|ST|125|51668|10717|22|
Hohenkammer|BY|96|48424|11525|22|
Kiebitzreihe|SH|171|53783|9617|22|
Geschwenda|TH|144|50732|10825|22|
Eisenbach (Hochschwarzwald)|BW|39|47961|8268|22|
Windischleuba|TH|3|51016|12469|22|
Dobel|BW|45|48800|8500|22|
Niederwinkling|BY|328|48883|12800|22|
Querumer Forst|NI|38|52304|10564|22|t
Bockenheim|RP|16|49607|8185|22|
Bendestorf|NI|124|53336|9962|22|
Beuern|HE|107|50628|8821|22|t
Banzkow|MV|193|53525|11523|22|
Obercunnersdorf|SN|332|50917|13560|22|n
Wohltorf|SH|163|53517|10283|22|
Aach|BW|159|47842|8854|22|
Holtland|NI|183|53283|7583|22|
Arberg|BY|12|49144|10617|22|
Bollschweil|BW|39|47921|7790|22|
Friedenweiler|BW|39|47918|8256|22|
Teuschnitz|BY|173|50398|11382|22|
Tiefenbach|BY|47|49185|12323|22|n
Wees|SH|169|54806|9517|22|
Ducherow|MV|354|53764|13782|22|
Niederbiel|HE|178|50555|8398|22|t
Elmenhorst|SH|172|53767|10267|22|
Weichering|BY|228|48717|11321|22|
Mehring|BY|6|48183|12783|22|
Panschwitz-Kuckau|SN|23|51234|14198|22|
Süderlügum|SH|164|54874|8911|22|
Heidgraben|SH|166|53708|9681|22|
Leinzell|BW|258|48849|9878|22|
Adelsried|BY|14|48425|10718|22|
Bernbeuren|BY|362|47737|10777|22|
Dettingen|BW|2|48262|9722|22|n
Danndorf|NI|132|52425|10913|22|
Bücken|NI|236|52779|9134|22|
Eitting|BY|82|48360|11891|22|
Kirchensittenbach|BY|242|49556|11422|22|
Geiersthal|BY|274|49046|12982|22|
Sayda|SN|217|50711|13422|22|
Weddingstedt|SH|161|54234|9091|22|
Aholming|BY|59|48735|12910|22|
Kurort Gohrisch|SN|332|50912|14107|22|n
Nachterstedt|ST|305|51801|11335|22|
Zeitlofs|BY|17|50262|9672|22|
Katzenelnbogen|RP|284|50267|7973|22|
Möhlau|ST|373|51731|12353|22|
Brokstedt|SH|171|53983|9817|22|
Hayingen|BW|280|48275|9478|22|
Sosa|SN|86|50499|12651|22|
Wechselburg|SN|217|51002|12777|22|
Leezen|MV|193|53663|11499|22|
Heede|NI|79|52992|7298|22|
Sillenstede|NI|99|53574|7985|22|n
Heimbuchenthal|BY|13|49889|9296|22|
Löbnitz|SN|238|51592|12464|22|
Rötgesbüttel|NI|108|52417|10533|22|
Todtmoos|BW|358|47740|8002|22|
Heltersberg|RP|335|49317|7717|22|
Silberstedt|SH|169|54517|9383|22|
Langfurth|BY|12|49101|10454|22|
Halbe|BB|56|52117|13700|22|
Rosenthal|HE|357|50974|8867|22|
Viernau|TH|307|50662|10558|22|
Hilgermissen|NI|236|52850|9167|22|
Katzhütte|TH|301|50552|11053|22|
Simmersfeld|BW|45|48617|8517|22|
Groß Köris|BB|56|52166|13659|22|
Kordel|RP|340|49833|6633|22|
Wachenroth|BY|85|49752|10713|22|
Wietzen|NI|236|52717|9083|22|
Ilmmünster|BY|265|48483|11500|22|
Insheim|RP|334|49158|8147|22|
Gutach (Schwarzwaldbahn)|BW|255|48248|8213|22|
Rieschweiler-Mühlbach|RP|335|49233|7500|22|
Fürstenhausen|SL|277|49241|6868|22|n
Neukalen|MV|209|53823|12790|21|
Wiesensteig|BW|114|48561|9625|21|
Muldenstein|ST|11|51672|12346|21|
Gomadingen|BW|280|48400|9391|21|
Eimeldingen|BW|194|47633|7600|21|
Hehlen|NI|142|51989|9470|21|
Hessigheim|BW|191|48994|9186|21|
Laar|NI|256|52356|8254|21|n
Willmering|BY|47|49250|12667|21|
Bad Bibra|ST|42|51208|11585|21|
Fremdingen|BY|65|48972|10458|21|
Rottenacker|BW|2|48235|9690|21|
Wasbek|SH|168|54074|9897|21|
Dohma|SN|332|50917|13933|21|
Großenbrode|SH|165|54383|11083|21|
Ruhmannsfelden|BY|274|48983|12984|21|
Bartholomä|BW|258|48754|9988|21|
Roßhaupten|BY|117|48429|10469|21|n
Waldthurn|BY|233|49672|12329|21|
Wallhausen|ST|206|51461|11208|21|
Hespe|NI|306|52330|9108|21|
Oberpframmern|BY|72|48022|11813|21|
Wefensleben|ST|44|52183|11161|21|
Obertrubach|BY|91|49700|11350|21|
Saffig|RP|208|50383|7417|21|
Auerbach|BY|59|48804|13100|21|
Wilburgstetten|BY|12|49024|10395|21|
Sperenberg|BB|336|52141|13365|21|
Lottstetten|BW|358|47633|8567|21|
Osternienburg|ST|11|51794|12026|21|
Spiegelberg|BW|278|49041|9444|21|
Deutzen|SN|184|51112|12425|21|
Kirchdorf im Wald|BY|274|48910|13266|21|
Kirchheim|BY|380|49656|9858|21|
Unterdietfurt|BY|296|48383|12667|21|
Barendorf|NI|197|53229|10522|21|
Raisting|BY|362|47917|11100|21|
Zachenberg|BY|274|48967|13000|21|
Holzmaden|BW|88|48633|9517|21|
Krombach|BY|13|50083|9206|21|
Dittelsheim-Heßloch|RP|7|49744|8237|21|
Mehring|RP|340|49800|6833|21|
Schafstädt|ST|300|51381|11773|21|
Westerhausen|ST|125|51806|11056|21|
Scheuerfeld|RP|4|50787|7841|21|
Westerstetten|BW|2|48519|9955|21|
Breitenberg|BY|263|48704|13793|21|
Ipsheim|BY|232|49528|10482|21|
Neuburg|MV|193|53407|11917|21|n
Haibach|BY|296|48536|12987|21|n
Gottfrieding|BY|64|48637|12536|21|
Felde|SH|168|54300|9933|21|
Presseck|BY|174|50228|11555|21|
Grosselfingen|BW|381|48332|8887|21|
Rosche|NI|344|52987|10752|21|
Hohenfels|BY|229|49204|11848|21|
Ribbesbüttel|NI|108|52434|10510|21|
Muhr am See|BY|365|49154|10718|21|
Sachsenhagen|NI|306|52397|9268|21|
Zielitz|ST|44|52290|11676|21|
Birkenfeld|BY|200|49859|9696|21|
Lauenbrück|NI|294|53200|9567|21|
Waal|BY|259|47997|10778|21|
Waidhofen|BY|228|48577|11335|21|
Weitersburg|RP|208|50417|7600|21|
Itzstedt|SH|170|53808|10158|21|
Lohberg|BY|47|49176|13106|21|
Ringelai|BY|98|48813|13471|21|
Busdorf|SH|167|54104|10082|21|n
Dirlewang|BY|348|48002|10503|21|
Zwiefalten|BW|280|48234|9462|21|
Rieneck|BY|200|50094|9648|21|
Colmberg|BY|12|49355|10412|21|
Reichersbeuern|BY|19|47767|11633|21|
Schauenstein|BY|140|50278|11742|21|
Weibersbrunn|BY|13|49931|9366|21|
Erkenbrechtsweiler|BW|88|48557|9432|21|
Melsbach|RP|235|50483|7483|21|
Dietersheim|BY|232|49556|10541|21|
Albertstadt|SN|68|51083|13767|21|n
Geiselbach|BY|13|50123|9197|21|
Filsum|NI|183|53242|7628|21|
Altmittweida|SN|217|50967|12950|21|
Hohenwarth|BY|47|49200|12933|21|
Iggensbach|BY|59|48730|13142|21|
Scheden|NI|116|51450|9733|21|
Sipplingen|BW|33|47797|9097|21|
Lawalde|SN|115|51083|14600|21|
Meerbeck|NI|306|52342|9151|21|
Pforzen|BY|259|47930|10614|21|
Neu Kaliß|MV|193|53175|11294|21|
Prettin|ST|373|51661|12924|21|
Blaibach|BY|47|49167|12817|21|
Wulften|NI|116|51660|10174|21|
Deuerling|BY|275|49037|11910|21|
Gau-Bickelheim|RP|7|49835|8021|21|
Kirchgellersen|NI|197|53233|10300|21|
Toppenstedt|NI|124|53264|10114|21|
Rechtsupweg|NI|15|53533|7333|21|
Schirmitz|BY|233|49650|12167|21|
Falkenau|SN|217|50856|13117|21|
Mackenbach|RP|148|49467|7583|21|
Benningen|BY|348|47967|10217|21|
Erfde|SH|169|54300|9317|21|
Bargstedt|NI|323|53467|9450|21|
Thiersheim|BY|378|50076|12126|21|
Lindewitt|SH|169|54700|9200|21|
Seelitz|SN|217|51033|12817|21|
Weisweil|BW|78|48199|7677|21|
Gramzow|BB|343|53212|14008|21|
Kirchheim am Ries|BW|258|48879|10400|21|
Ringsheim|BW|255|48248|7778|21|
Fichtelberg|BY|24|50003|11854|21|
Frittlingen|BW|341|48127|8708|21|
Niederschöna|SN|217|50967|13419|21|
Lewenberg|MV|313|53646|11408|21|t
Bacharach|RP|204|50057|7770|21|
Egloffstein|BY|91|49702|11258|21|
Berg (Pfalz)|RP|106|48984|8202|21|
Hundsangen|RP|369|50450|7983|21|
Lehesten|TH|298|50983|11583|21|
Dürnau|BW|114|48641|9635|21|
Laußnitz|SN|23|51250|13883|21|
Nennhausen|BB|126|52600|12500|21|
Schönhausen (Elbe)|ST|326|52581|12039|21|
Ammerndorf|BY|102|49423|10850|20|
Westeregeln|ST|305|51963|11393|20|
Assamstadt|BW|201|49428|9686|20|
Ebendorf|ST|44|52186|11575|20|n
Albertshofen|BY|156|49767|10167|20|
Kleinrinderfeld|BY|380|49700|9845|20|
Oberhausen|BY|362|47783|11133|20|
Großörner|ST|206|51615|11490|20|
Illschwang|BY|9|49450|11683|20|
Neuhof an der Zenn|BY|232|49457|10646|20|
Raddestorf|NI|236|52450|8967|20|
Großrudestedt|TH|333|51093|11100|20|
Hohenaspe|SH|171|53989|9528|20|
Bahrdorf|NI|132|52386|11000|20|
Gittelde|NI|116|51798|10188|20|
Walderbach|BY|47|49183|12383|20|
Bischofferode|TH|73|51497|10444|20|
Lörzweiler|RP|204|49898|8295|20|
Samtens|MV|355|54355|13293|20|
Sandersleben|ST|206|51678|11568|20|
Elsdorf|NI|294|53241|9351|20|
Großkorbetha|ST|42|51260|12030|20|
Zuzenhausen|BW|285|49296|8822|20|
Jatznick|MV|354|53580|13940|20|
Laußig|SN|238|51547|12629|20|
Penkun|MV|354|53297|14236|20|
Weißbach|BW|141|49297|9595|20|
Heidenau|NI|124|53317|9667|20|
Neuhäusel|RP|369|50384|7710|20|
Hüffenhardt|BW|226|49292|9082|20|
Mitterskirchen|BY|296|48350|12733|20|
Nordhalben|BY|173|50374|11510|20|
Oberleichtersbach|BY|17|50283|9800|20|
Westerheim|BY|348|48017|10300|20|
Wessobrunn|BY|362|47874|11025|20|
Beltheim|RP|282|50106|7462|20|
Elsendorf|BY|153|48708|11810|20|
Bischofsgrün|BY|24|50051|11800|20|
Deiningen|BY|65|48867|10567|20|
Miehlen|RP|284|50226|7832|20|
Hochdorf|BW|29|48026|9788|20|
Hausen|BY|153|48860|12006|20|
Landscheid|RP|28|49983|6767|20|
Münsterhausen|BY|117|48310|10455|20|
Niederkirchen|RP|148|49583|7700|20|
Niepars|MV|355|54314|12924|20|
Adelberg|BW|114|48762|9600|20|
Remlingen|NI|375|52114|10674|20|
Borstel-Hohenraden|SH|166|53683|9817|20|
Handorf|NI|197|53341|10346|20|
Karsdorf|ST|42|51271|11658|20|
Grünendeich|NI|323|53570|9612|20|
Neusorg|BY|337|49933|11967|20|
Niedernwöhren|NI|306|52352|9148|20|
Lampertswalde|SN|210|51311|13677|20|
Wolfstein|RP|175|49584|7605|20|
Hettingen|BW|316|48216|9232|20|
Arnschwang|BY|47|49277|12816|20|
Schönau|BY|296|48483|12850|20|
Altfraunhofen|BY|181|48450|12167|20|
Kötzschau|ST|300|51312|12130|20|
Spay|RP|208|50259|7648|20|
Bordelum|SH|164|54633|8933|20|
Horka|SN|23|51263|14255|20|n
Diesdorf|ST|44|52131|11565|20|t
Ottensoos|BY|242|49510|11342|20|
Obergriesbach|BY|1|48423|11068|20|
Rhumspringe|NI|116|51583|10300|20|
Bönebüttel|SH|167|54083|10067|20|
Arnbruck|BY|274|49130|12998|20|
Nentershausen|RP|369|50417|7933|20|
Wettin|ST|300|51586|11806|20|
Altenau|NI|109|51801|10442|20|
Förderstedt|ST|305|51897|11634|20|
Bühlerzell|BW|314|49003|9921|20|
Essingen|RP|334|49236|8175|20|
Polsingen|BY|365|48921|10712|20|
Saldenburg|BY|98|48773|13356|20|
Hackenheim|RP|18|49825|7899|20|
Sankt Andreasberg|NI|109|51710|10519|20|
Schönthal|BY|47|49350|12600|20|
Wolpertshausen|BW|314|49168|9845|20|
Kitzen|SN|184|51222|12224|20|
Rottenbach|TH|301|50688|11167|20|
Eichenried|BY|82|48278|11782|20|n
Teunz|BY|310|49483|12383|20|
Kirrweiler (Pfalz)|RP|334|49301|8163|20|
Berkenthin|SH|163|53733|10650|20|
Hausen|BY|215|49870|9210|20|
Krün|BY|103|47505|11279|20|
Marienhafe|NI|15|53523|7273|20|
Schwanfeld|BY|312|49922|10139|20|
Berghülen|BW|2|48464|9761|20|
Jänschwalde|BB|321|51861|14498|20|
Kelberg|RP|356|50292|6920|20|
Pobershau|SN|86|50641|13218|20|
Illmensee|BW|316|47862|9372|20|
Osten|NI|54|53700|9200|20|
Kirchdorf|NI|62|52595|8835|20|
Friedersdorf|ST|11|51648|12366|20|
Nordrach|BW|255|48400|8083|20|
Rieder|ST|125|51733|11167|20|
Seth|SH|170|53847|10174|20|
Egenhausen|BW|45|48567|8617|20|
Harxheim|RP|204|49905|8264|20|
Magdala|TH|364|50907|11448|20|
Greifenberg|BY|180|48071|11084|20|
Ausleben|ST|44|52090|11112|20|
Buchholz|NI|294|53009|9563|20|n
Wremen|NI|54|53650|8517|20|
Rimbach|BY|47|49233|12883|20|
Ofterschwang|BY|243|47500|10233|20|
Schönfeld|SN|210|51300|13700|20|
Esselbach|BY|200|49855|9526|20|
Weidenthal|RP|16|49417|8000|20|
Altendorf|BY|187|50084|11168|20|n
Ammerthal|BY|9|49441|11762|20|
Groß Oesingen|NI|108|52648|10464|20|
Neinstedt|ST|125|51750|11087|20|
Velgast|MV|355|54272|12811|20|
Waldrach|RP|340|49746|6745|20|
Lostau|ST|147|52209|11738|20|
Sulzheim|BY|312|49950|10333|20|
Aitrang|BY|259|47817|10533|20|
Edelsfeld|BY|9|49576|11696|20|
Kummerfeld|SH|166|53693|9791|20|
Hausen (Wied)|RP|235|50542|7407|20|
Simmertal|RP|18|49810|7523|20|
Egmating|BY|72|48004|11795|20|
Bichl|BY|19|47720|11412|20|
Oberdischingen|BW|2|48300|9833|20|
Ranis|TH|299|50661|11569|20|
Helpsen|NI|306|52311|9117|20|
Hetzerath|RP|28|49883|6817|20|
Katzwinkel|RP|4|50815|7822|20|
Bernstadt|BW|2|48500|10026|20|
Igel|RP|340|49710|6555|20|
Wirsberg|BY|174|50106|11605|20|
Delingsdorf|SH|172|53700|10250|20|
Piesport|RP|28|49886|6916|20|
Birgte|NW|325|52248|7648|20|n
Fedderwarden|NI|99|53561|8044|20|n
Schillig|NI|99|53704|8022|20|n
Seedorf|BW|297|48249|8490|20|n
Sickenhausen|BW|342|48532|9181|20|n
Waffenbrunn|BY|47|49267|12667|19|
Steinfeld|RP|334|49048|8037|19|
Ralingen an der Sauer|RP|340|49817|6500|19|
Badenhausen|NI|116|51770|10205|19|
Langenstein|ST|125|51856|10988|19|
Oeversee|SH|169|54700|9433|19|
Fambach|TH|307|50733|10367|19|
Plaue|TH|144|50778|10900|19|
Bernau|BW|358|47800|8038|19|
Albshausen|HE|178|50544|8438|19|t
Langeoog|NI|374|53750|7483|19|
Neusitz|BY|12|49372|10226|19|
Osloß|NI|108|52469|10680|19|
Schmiedefeld am Rennsteig|TH|331|50609|10813|19|
Untersteinach|BY|174|50133|11517|19|
Lubmin|MV|354|54135|13617|19|
Lehrensteinsfeld|BW|131|49131|9327|19|
Kindelbrück|TH|333|51262|11090|19|
Lohe-Rickelshof|SH|161|54188|9071|19|
Weilersbach|BY|91|49750|11117|19|
Greffern|BW|271|48752|8005|19|n
Möllenhagen|MV|209|53524|12929|19|
Dienheim|RP|204|49837|8350|19|
Markt Bibart|BY|232|49648|10425|19|
Garz|MV|355|54318|13351|19|
Gau-Bischofsheim|RP|204|49916|8273|19|
Theißen|ST|42|51088|12107|19|
Rothenbuch|BY|13|49965|9394|19|
Thal|TH|360|50917|10392|19|n
Parsau|NI|108|52535|10890|19|
Teising|BY|6|48227|12611|19|
Hangard|SL|231|49383|7210|19|n
Prohn|MV|355|54369|13024|19|
Gartenstadt|NI|38|52235|10506|19|t
Pörnbach|BY|265|48617|11467|19|
Widdern|BW|131|49318|9422|19|
Wulsbüttel|NI|54|53317|8667|19|
Dormitz|BY|91|49598|11118|19|
Straußfurt|TH|333|51167|10983|19|
Glaubitz|SN|210|51325|13378|19|
Thuine|NI|79|52500|7483|19|
Jacobsdorf|BB|249|52333|14350|19|
Neufra|BW|29|48129|9476|19|n
Pirk|BY|233|49633|12167|19|
Walpertskirchen|BY|82|48258|11975|19|
Rohrdorf|BW|45|48567|8700|19|
Groß Kummerfeld|SH|170|54050|10083|19|
Siek|SH|172|53633|10300|19|
Aham|BY|82|48348|12162|19|n
Stödtlen|BW|258|49000|10300|19|
Otzing|BY|59|48761|12809|19|
Remse|SN|383|50850|12567|19|
Viöl|SH|164|54567|9183|19|
Waldbreitbach|RP|235|50550|7417|19|
Breitenbach|HE|135|50957|9783|19|n
Obhausen|ST|300|51392|11653|19|
Wonfurt|BY|127|50017|10467|19|
Höingen|HE|207|50719|8920|19|n
Hadmersleben|ST|44|51993|11303|19|
Kell am See|RP|340|49634|6824|19|
Spardorf|BY|85|49608|11056|19|
Windesheim|RP|18|49900|7817|19|
Altleiningen|RP|16|49508|8073|19|
Gablenz|SN|115|51533|14667|19|
Leezdorf|NI|15|53550|7300|19|
Mähring|BY|337|49911|12524|19|
Mühltroff|SN|353|50539|11928|19|
Wasbüttel|NI|108|52413|10594|19|
Boos|BY|348|48075|10195|19|
Konradsreuth|BY|233|49742|12296|19|n
Eydelstedt|NI|62|52692|8547|19|
Lautenbach|BW|255|48482|8027|19|
Hörgertshausen|BY|96|48550|11867|19|
Raubach|RP|235|50575|7625|19|
Neidlingen|BW|88|48579|9564|19|
Beetzendorf|ST|5|52702|11089|19|
Birenbach|BW|114|48747|9661|19|
Chostlarn|BY|263|48371|13121|19|n
Nagel|BY|378|49983|11917|19|
Motten|BY|17|50396|9772|19|
Samswegen|ST|44|52261|11562|19|
Bad Sülze|MV|355|54111|12660|19|
Donnersdorf|BY|312|49967|10417|19|
Pinzberg|BY|91|49690|11102|19|
Taching am See|BY|338|47959|12729|19|
Harbke|ST|44|52189|11046|19|
Hettenshausen|BY|265|48500|11500|19|
Aidhausen|BY|127|50150|10433|19|
Sünching|BY|275|48878|12351|19|
Hassel|NI|62|52697|8832|19|n
Midlum|NI|54|53731|8617|19|
Kaltenengers|RP|208|50417|7550|19|
Unnau|RP|369|50649|7908|19|
Appel|NI|124|53391|9746|19|
Rimschweiler|RP|335|49219|7376|19|n
Albersweiler|RP|334|49219|8030|19|
Usedom|MV|354|53875|13924|19|
Grünbach|SN|353|50450|12362|19|
Kuhardt|RP|106|49146|8314|19|
Henfenfeld|BY|242|49498|11391|19|
Reichartshausen|BW|285|49355|8945|19|
Heuchlingen|BW|258|48852|9944|19|
Münsterdorf|SH|171|53902|9541|19|
Körner|TH|347|51231|10589|19|
Rhinow|BB|126|52751|12342|19|
Gutenzell-Hürbel|BW|29|48117|9983|19|
Berga|ST|206|51456|11007|19|
Nittel|RP|340|49650|6450|19|
Lonnerstadt|BY|85|49699|10767|19|
Langenbogen|ST|300|51483|11778|19|
Bromskirchen|HE|357|51094|8626|19|
Narsdorf|SN|184|51017|12717|19|
Ahlsdorf|ST|206|51545|11466|19|
Markersbach|SN|86|50535|12862|19|
Schwarzach|BW|271|48747|8037|19|n
Dorfprozelten|BY|215|49781|9380|19|
Leiferde|NI|304|52204|10508|19|n
Balge|NI|236|52717|9167|19|
Gusterath|RP|340|49700|6717|19|
Horhausen|RP|4|50587|7530|19|
Dernau|RP|0|50533|7050|19|
Droyßig|ST|42|51042|12026|19|
Lichte|TH|319|50517|11183|19|
Kurort Jonsdorf|SN|115|50858|14709|19|n
Walschleben|TH|333|51067|10933|19|
Welsleben|ST|305|52003|11638|19|
Breitnau|BW|39|47933|8083|19|
Kempenich|RP|0|50420|7117|19|
Sachsenhausen|HE|357|51243|9010|19|n
Pullenreuth|BY|337|49933|12000|19|
Immenreuth|BY|337|49900|11867|19|
Kirchberg an der Iller|BW|29|48133|10083|19|
Rauen|BB|249|52332|14028|19|
Elkenroth|RP|4|50733|7883|19|
Probsteierhagen|SH|167|54362|10288|18|
Radbruch|NI|197|53317|10283|18|
Kaltennordheim|TH|307|50626|10159|18|
Erlbach|SN|353|50317|12367|18|
Niederalteich|BY|59|48766|13024|18|
Singhofen|RP|284|50274|7833|18|
Leutesdorf|RP|235|50450|7383|18|
Weinsheim|RP|18|49833|7767|18|
Offstein|RP|7|49606|8238|18|
Tremsbüttel|SH|172|53744|10310|18|
Werben|BB|321|51817|14183|18|
Bernitt|MV|292|53904|11887|18|
Freiburg (Elbe)|NI|323|53825|9288|18|
Kissenbrück|NI|375|52110|10590|18|
Rittersgrün|SN|86|50480|12793|18|
Römhild|TH|136|50396|10539|18|
Uettingen|BY|380|49795|9731|18|
Velden|BY|242|49614|11510|18|
Ebergötzen|NI|116|51571|10106|18|
Jembke|NI|108|52500|10767|18|
Pettstadt|BY|21|49830|10928|18|
Blankenfelde|BE|27|52619|13391|18|t
Ering|BY|296|48299|13150|18|
Schmalfeld|SH|170|53883|9967|18|
Leimbach|TH|360|50817|10200|18|
Schönborn|BB|76|51600|13490|18|
Teupitz|BB|56|52130|13620|18|
Bischbrunn|BY|200|49870|9489|18|
Altewiek|NI|38|52262|10530|18|t
Wülknitz|SN|210|51367|13400|18|
Bechtheim|RP|7|49728|8292|18|
Alt Duvenstedt|SH|168|54367|9650|18|
Rüdnitz|BB|22|52721|13625|18|
Zandt|BY|47|49150|12733|18|
Arzbach|RP|284|50379|7750|18|
Eschach|BW|258|48888|9870|18|
Kröslin|MV|354|54117|13751|18|
Nellingen|BW|2|48542|9790|18|
Lamerdingen|BY|259|48092|10740|18|
Sankt Martin|RP|334|49300|8105|18|
Adelmannsfelden|BW|258|48955|10005|18|
Merklingen|BW|2|48511|9755|18|
Großsolt|SH|169|54700|9517|18|
Gebhardshain|RP|4|50750|7817|18|
Maitenbeth|BY|221|48150|12093|18|
Ruppertshofen|BW|258|48883|9815|18|
Tannhausen|BW|258|48979|10361|18|
Gelting|SH|169|54750|9900|18|
Feldberg|BW|39|47774|7641|18|n
Eckartsberga|ST|42|51124|11560|18|
Gerzen|BY|181|48507|12427|18|
Ramsen|RP|66|49537|8013|18|
Wansleben am See|ST|206|51460|11751|18|
Pratau|ST|373|51842|12644|18|n
Immelborn|TH|360|50792|10278|18|
Blekendorf|SH|167|54282|10658|18|
Bramstedt|NI|54|53366|8690|18|
Süpplingen|NI|132|52228|10904|18|
Himbergen|NI|344|53094|10729|18|
Stötten am Auerberg|BY|259|47739|10689|18|
Haldenwang|BY|117|48438|10448|18|
Marktschellenberg|BY|25|47697|13043|18|
Schondra|BY|17|50268|9863|18|
Gerswalde|BB|343|53170|13748|18|
Oerel|NI|294|53483|9050|18|
Schleching|BY|338|47721|12395|18|
Elbe|NI|375|52083|10283|18|
Hagelstadt|BY|275|48900|12217|18|
Hennstedt|SH|161|54283|9167|18|
Wolfertschwenden|BY|348|47894|10267|18|
Zscherndorf|ST|11|51611|12268|18|n
Sankt Märgen|BW|39|48008|8093|18|
Kleinkahl|BY|13|50117|9267|18|
Stöttwang|BY|259|47883|10717|18|
Ditfurt|ST|125|51833|11200|18|
Goldbach|TH|364|51046|11433|18|n
Hafenlohr|BY|200|49869|9602|18|
Karsbach|BY|200|50041|9785|18|
Wacken|SH|171|54021|9376|18|
Althegnenberg|BY|101|48233|11067|18|
Steinweiler|RP|106|49121|8141|18|
Steina|SN|23|51200|14050|18|
Groß Lindow|BB|249|52233|14533|18|
Rattenberg|BY|328|49086|12749|18|
Rettenbach|BY|47|49067|12450|18|
Kirchberg|SN|86|50761|12765|18|n
Hohetor|NI|38|52263|10512|18|t
Lünne|NI|79|52430|7426|18|
Brennberg|BY|275|49067|12400|18|
Hohendodeleben|ST|44|52104|11505|18|
Mainstockheim|BY|156|49772|10148|18|
Rasdorf|HE|100|50717|9900|18|
Nauendorf|ST|300|51602|11885|18|
Obernheim-Kirchenarnbach|RP|335|49350|7583|18|
Obernbreit|BY|156|49659|10164|18|
Tangstedt|SH|166|53677|9849|18|
Sallgast|BB|76|51589|13849|18|
Gebsattel|BY|12|49350|10200|18|
Hainewalde|SN|115|50910|14704|18|
Wallertheim|RP|7|49836|8051|18|
Westendorf|BY|259|47933|10717|18|
Eisdorf am Harz|NI|116|51762|10176|18|n
Schiltberg|BY|1|48463|11249|18|
Bei der Höhne|NI|294|53514|9112|18|n
Monzingen|RP|18|49798|7593|18|
Eppishausen|BY|348|48167|10517|18|
Patersdorf|BY|274|49017|12983|18|
Schenkenzell|BW|297|48312|8372|18|
Borkheide|BB|269|52217|12850|18|
Itterbeck|NI|111|52506|6804|18|
Munningen|BY|65|48917|10600|18|
Voltlage|NI|256|52433|7750|18|
Altenriet|BW|88|48591|9222|18|
Fuchsstadt|BY|17|50108|9934|18|
Rullstorf|NI|197|53286|10530|18|
Langenburg|BW|314|49254|9857|18|
Solnhofen|BY|365|48896|10996|18|
Börtlingen|BW|114|48754|9632|18|
Alsenz|RP|66|49717|7817|18|
Ebersbach-Musbach|BW|272|47967|9583|18|
Milmersdorf|BB|343|53112|13642|18|
Berthelsdorf|SN|332|51047|14222|18|n
Blankenrath|RP|51|50039|7302|18|
Woringen|BY|348|47917|10200|18|
Groß Rosenburg|ST|305|51917|11892|18|
Konzell|BY|328|49072|12711|18|
Trunkelsberg|BY|348|48000|10217|18|
Vorra|BY|242|49557|11494|18|
Asendorf|NI|124|53293|9979|18|
Nienhagen|MV|292|54149|12174|18|
Bienrode|NI|108|52321|10526|18|n
Hartenholm|SH|170|53899|10060|18|
Ponitz|TH|3|50858|12423|18|n
Sandstedt|NI|54|53360|8521|18|
Sulzfeld|BY|290|50260|10405|18|
Michelsneukirchen|BY|47|49123|12553|18|
Ramsau|BY|221|48173|12230|18|n
Schöngeising|BY|101|48141|11204|18|
Jersbek|SH|172|53733|10217|18|
Neidenstein|BW|285|49317|8885|18|
Dorfchemnitz|SN|86|50664|12836|18|n
Marktzeuln|BY|187|50167|11167|18|
Moisburg|NI|124|53406|9699|18|
Neukirchen|BY|328|48975|12756|18|
Sparneck|BY|140|50162|11844|18|
Niederlauer|BY|290|50294|10177|18|
Seehausen|ST|44|52103|11292|18|
Laufdorf|HE|178|50516|8460|18|t
Jünkerath|RP|356|50344|6581|17|
Himmelstadt|BY|200|49924|9802|17|
Ottersheim|RP|106|49191|8232|17|
Quarnbek|SH|168|54333|9983|17|
Schönau-Berzdorf auf dem Eigen|SN|115|51064|14884|17|
Neunkirchen|BW|226|49387|9011|17|
Scheuring|BY|180|48168|10896|17|
Kollmar|SH|171|53729|9479|17|
Reut|BY|263|48592|13123|17|n
Breitenfelde|SH|163|53606|10633|17|
Eggermühlen|NI|256|52567|7817|17|
Vagen|BY|291|47874|11884|17|n
Bad Suderode|ST|125|51733|11117|17|
Ramsau|BY|25|47617|12900|17|
Rehden|NI|62|52610|8481|17|
Großbardau|SN|184|51204|12698|17|
Crostau|SN|23|51085|14456|17|
Dittenheim|BY|365|49055|10792|17|
Wetschen|NI|62|52613|8449|17|
Dotternhausen|BW|381|48228|8792|17|
Meudt|RP|369|50499|7895|17|
Neukirch|SN|23|51283|13983|17|
Rammelsbach|RP|175|49542|7444|17|
Röthenbach (Allgäu)|BY|189|47623|9974|17|
Barum|NI|197|53350|10400|17|
Halle|NI|142|51991|9565|17|
Ihlienworth|NI|54|53733|8917|17|
Marktsteft|BY|156|49696|10136|17|
Thalfang|RP|28|49750|7000|17|
Hohenleuben|TH|112|50711|12054|17|
Horrenberg|BW|285|49280|8781|17|t
Reeßum|NI|294|53133|9217|17|
Hergisdorf|ST|206|51533|11483|17|
Train|BY|153|48733|11833|17|
Odernheim am Glan|RP|18|49765|7704|17|
Zaisenhausen|BW|149|49107|8813|17|
Leutenbach|BY|91|49710|11172|17|
Melsdorf|SH|168|54317|10033|17|
Eggingen|BW|358|47700|8400|17|
Fuchsmühl|BY|337|49923|12146|17|
Gelbensande|MV|292|54203|12302|17|
Werda|SN|353|50438|12305|17|
Rückersdorf|BB|76|51570|13572|17|
Rechtmehring|BY|221|48117|12167|17|
Rottenbuch|BY|362|47733|10967|17|
Königsfeld|SN|217|51067|12750|17|
Vachendorf|BY|338|47843|12606|17|
Ahausen|NI|294|53067|9317|17|
Aufhausen|BY|275|48872|12282|17|
Bruchweiler-Bärenbach|RP|335|49117|7800|17|
Hattert|RP|369|50667|7767|17|
Elsdorf-Westermühlen|SH|168|54267|9517|17|
Flechtingen|ST|44|52331|11242|17|
Alsdorf|RP|4|50777|7886|17|
Wildenhain|SN|210|51308|13477|17|
Hofstetten|BY|180|48008|10971|17|
Groß Börnecke|ST|305|51885|11470|17|
Koserow|MV|354|54052|14002|17|
Adenbüttel|NI|108|52380|10451|17|
Königstein|BY|9|49608|11631|17|
Kettenkamp|NI|256|52583|7833|17|
Bach|BY|310|49400|12383|17|n
Norddeich|NI|15|53614|7160|17|n
Untermerzbach|BY|127|50128|10856|17|
Heimertingen|BY|348|48033|10150|17|
Hedersleben|ST|125|51859|11250|17|
Martinshöhe|RP|148|49367|7483|17|
Arneburg|ST|326|52676|12005|17|
Franzburg|MV|355|54185|12882|17|
Syrau|SN|353|50543|12079|17|
Wölpinghausen|NI|306|52417|9233|17|
Kettershausen|BY|348|48183|10267|17|
Niedercunnersdorf|SN|115|51054|14658|17|
Fleckeby|SH|168|54483|9700|17|
Juist|NI|15|53678|6996|17|
Langenneufnach|BY|14|48267|10600|17|
Leese|NI|236|52500|9117|17|
Nieder-Gründau|HE|199|50211|9108|17|n
Flossenbürg|BY|233|49733|12350|17|
Holzheim|BY|227|48383|10100|17|
Kramerhof|MV|355|54354|13054|17|
Börgerende-Rethwisch|MV|292|54142|11925|17|
Damp|SH|168|54585|10018|17|
Haseldorf|SH|166|53638|9592|17|
Calvörde|ST|44|52396|11295|17|
Witzmannsberg|BY|263|48622|13494|17|
Haverlah|NI|375|52067|10167|17|
Holleben|ST|300|51440|11899|17|
Vockerode|ST|373|51847|12352|17|
Völkenrode|NI|264|52304|10441|17|n
Berstadt|HE|370|50426|8866|17|n
Feilbingert|RP|18|49767|7800|17|
Stoßdorf|NW|287|50782|7251|17|n
Bidingen|BY|259|47830|10726|17|
Hermersberg|RP|335|49317|7633|17|
Stiefenhofen|BY|189|47593|10004|17|
Saarhölzbach|SL|212|49516|6607|17|n
Guttau|SN|23|51259|14561|17|
Kronburg|BY|348|47904|10157|17|
Lichtenberg|SN|23|51183|13967|17|
Aholfing|BY|328|48943|12469|17|
Oelixdorf|SH|171|53927|9564|17|
Kirchheim an der Weinstraße|RP|16|49537|8181|17|
Spechbach|BW|285|49346|8883|17|
Bayerbach|BY|181|48704|12298|17|
Ohmden|BW|88|48646|9527|17|
Stadt Wehlen|SN|332|50958|14031|17|
Wistedt|NI|124|53267|9683|17|
Ornbau|BY|12|49176|10658|17|
Dollern|NI|323|53533|9550|17|
Marienwerder|BB|22|52842|13599|17|
Ostseebad Prerow|MV|355|54445|12577|17|n
Hinterweidenthal|RP|335|49200|7750|17|
Katzweiler|RP|148|49500|7700|17|
Höfen an der Enz|BW|45|48800|8583|17|
Hohenburg|BY|9|49295|11799|17|
Heiligenstedten|SH|171|53933|9475|17|
Leubsdorf|RP|235|50550|7300|17|
Hergensweiler|BY|189|47617|9783|17|
Mühlhausen|BY|85|49754|10776|17|
Vinningen|RP|335|49156|7552|17|
Innernzell|BY|98|48852|13275|17|
Blankensee|MV|209|53404|13268|17|
Oberdachstetten|BY|12|49417|10433|17|
Ottenhofen|BY|82|48217|11883|17|
Westheim|RP|106|49246|8324|17|
Könitz|TH|301|50650|11488|17|
Petersdorf|BY|1|48517|11033|17|
Röllbach|BY|215|49773|9246|17|
Schlat|BW|114|48653|9706|17|
Berlstedt|TH|364|51061|11243|17|
Wilstedt|NI|294|53195|9096|17|
Albisheim (Pfrimm)|RP|66|49649|8094|17|
Hornbach|RP|335|49188|7369|17|
Pfaffenhofen|BY|1|48393|11206|17|n
Atting|BY|328|48894|12488|17|
Hornhausen|ST|44|52045|11171|17|
Wandersleben|TH|110|50900|10850|17|
Zweiflingen|BW|141|49256|9518|17|
Stedesdorf|NI|374|53633|7667|17|
Schellhorn|SH|167|54230|10294|17|
Neupotz|RP|106|49118|8319|17|
Drakenburg|NI|236|52687|9211|17|
Wiesenthau|BY|91|49713|11136|17|
Dürrlauingen|BY|117|48467|10429|17|
Eresing|BY|180|48087|11024|17|
Estorf|NI|236|52588|9142|17|
Ruderatshofen|BY|259|47817|10583|17|
Westergellersen|NI|197|53233|10250|17|
Alerheim|BY|65|48850|10617|17|
Altenahr|RP|0|50517|6992|17|
Beesten|NI|79|52433|7500|17|
Pinnow|MV|193|53602|11546|17|
Triebel/Vogtland|SN|353|50372|12121|17|
Trebgast|BY|174|50067|11550|17|
Breese|BB|270|53000|11800|17|
Hochstadt am Main|BY|187|50150|11171|17|
Quitzdorf am See|SN|115|51283|14767|17|
Stadtprozelten|BY|215|49785|9412|17|
Tettenweis|BY|263|48443|13270|17|
Oberröblingen|ST|206|51437|11308|17|
Hemdingen|SH|166|53767|9833|17|
Schaalby|SH|169|54550|9633|17|
Rohrbach|RP|334|49137|8129|16|
Mühlenbach|BW|255|48250|8117|16|
Stützerbach|TH|144|50633|10867|16|
Bobbau|ST|11|51688|12272|16|
Fahrenkrug|SH|170|53950|10250|16|
Attenweiler|BW|29|48133|9700|16|
Zinna|SN|238|51568|12954|16|
Zernien|NI|196|53068|10883|16|
Böbing|BY|362|47756|10989|16|
Dürbheim|BW|341|48056|8793|16|
Ködnitz|BY|174|50100|11533|16|
Blindheim|BY|63|48631|10620|16|
Ellenberg|BW|258|49017|10217|16|
Friesenhagen|RP|4|50904|7810|16|
Kleinlangheim|BY|156|49771|10284|16|
Ostseebad Dierhagen|MV|355|54292|12358|16|n
Schuntersdlg - West|NI|38|52295|10542|16|t
Pronstorf|SH|170|53950|10467|16|
Bliedersdorf|NI|323|53483|9567|16|
Oberstreu|BY|290|50403|10288|16|
Hollstadt|BY|290|50350|10300|16|
Pretzsch/Elbe|ST|373|51715|12807|16|
Elsnig|SN|238|51610|12928|16|
Marktbergel|BY|232|49442|10364|16|
Burggen|BY|362|47777|10817|16|
Ehrenburg|NI|62|52750|8700|16|
Heemsen|NI|236|52700|9267|16|
Nortmoor|NI|183|53246|7572|16|
Emtinghausen|NI|350|52933|8967|16|
Gerolsheim|RP|16|49548|8264|16|
Großensee|SH|172|53613|10340|16|
Sennewitz|ST|300|51543|11952|16|
Blankenbach|BY|13|50067|9233|16|
Haselbach|BY|263|48646|13390|16|n
Stulln|BY|310|49417|12133|16|
Zerf|RP|340|49600|6683|16|
Framersheim|RP|7|49758|8174|16|
Obersüßbach|BY|181|48617|11950|16|
Finningen|BY|63|48654|10499|16|
Kroppenstedt|ST|44|51942|11308|16|
Wörlitz|ST|373|51842|12421|16|
Gernrode|TH|73|51400|10400|16|
Bergwitz|ST|373|51795|12590|16|n
Röttingen|BY|380|49510|9971|16|
Aiglsbach|BY|153|48692|11708|16|
Leezen|SH|170|53867|10250|16|
Siegelsbach|BW|131|49270|9090|16|
Deilingen|BW|341|48174|8785|16|
Krummennaab|BY|337|49833|12100|16|
Pouch|ST|11|51623|12401|16|
Ronsberg|BY|259|47896|10416|16|
Banteln|NI|137|52067|9750|16|
Jugenheim|RP|204|49894|8085|16|
Rodleben|ST|61|51896|12201|16|
Unterreit|BY|221|48117|12333|16|
Albig|RP|7|49774|8121|16|
Etzenricht|BY|233|49633|12100|16|
Fischbach bei Dahn|RP|335|49088|7712|16|
Niederfüllbach|BY|50|50220|10991|16|
Gudow|SH|163|53556|10770|16|
Gundersheim|RP|7|49696|8202|16|
Ahnsbeck|NI|46|52611|10285|16|
Krauthausen|TH|360|51017|10267|16|
Püchersreuth|BY|233|49750|12233|16|
Alpenrod|RP|369|50633|7867|16|
Saulgrub|BY|103|47666|11025|16|
Sommerhausen|BY|380|49704|10026|16|
Huisheim|BY|65|48825|10703|16|
Schlaitdorf|BW|88|48604|9223|16|
Enkirch|RP|28|49984|7130|16|
Reichertsheim|BY|221|48200|12283|16|
Reichling|BY|180|47923|10928|16|
Wölfis|TH|110|50808|10779|16|
Hamburg Altstadt|HH|121|53550|10000|16|
Hofstetten|BW|255|48258|8066|16|
Dombühl|BY|12|49254|10285|16|
Marktschorgast|BY|174|50095|11655|16|
Burglauer|BY|290|50276|10179|16|
Mertesdorf|RP|340|49772|6733|16|
Schobüll|SH|164|54509|9006|16|
Eurasburg|BY|1|48333|11083|16|
Nübbel|SH|168|54267|9617|16|
Osann-Monzel|RP|28|49917|6950|16|
Brackel|NI|124|53300|10049|16|
Oberweißbach|TH|301|50582|11144|16|
Sieverstedt|SH|169|54641|9470|16|
Lunden|SH|161|54331|9025|16|
Mönchenholzhausen|TH|364|50967|11150|16|
Bayerbach|BY|296|48410|13144|16|
Erlenmoos|BW|29|48065|9976|16|
Frankleben|ST|300|51311|11929|16|
Niederklein|HE|207|50794|8997|16|n
Steinkirchen|NI|323|53566|9611|16|
Hammerbrook|HH|121|53545|10030|16|t
Seeburg|NI|116|51567|10150|16|
Hochstetten-Dhaun|RP|18|49800|7500|16|
Oberottmarshausen|BY|14|48237|10858|16|
Büchenbeuren|RP|282|49921|7280|16|
Eschenlohe|BY|72|48017|12030|16|n
Argenthal|RP|282|49967|7600|16|
Hormersdorf|SN|86|50674|12882|16|
Höhnstedt|ST|300|51503|11738|16|
Postau|BY|181|48650|12333|16|
Marnheim|RP|66|49633|8040|16|
Niederelbert|RP|369|50408|7810|16|
Artlenburg|NI|197|53372|10488|16|
Crawinkel|TH|110|50783|10783|16|
Fischerbach|BW|255|48287|8110|16|
Ziltendorf|BB|249|52206|14624|16|
Hermsdorf|ST|44|52187|11476|16|
Lieberose|BB|56|51985|14300|16|
Aub|BY|380|49553|10065|16|
Minfeld|RP|106|49072|8145|16|
Rentweinsdorf|BY|127|50063|10799|16|
Gröden|BB|76|51400|13567|16|
Luisenthal|SL|277|49249|6901|16|n
Trogen|BY|140|50367|11950|16|
Niederwangen|BW|272|47672|9799|16|n
Schapen|NI|375|52280|10605|16|n
Langsur|RP|340|49724|6499|16|
Volkenschwand|BY|153|48600|11883|16|
Euerdorf|BY|17|50148|10023|16|
Kamp-Bornhofen|RP|284|50223|7624|16|
Wattenheim|RP|16|49522|8062|16|
Eching am Ammersee|BY|180|48080|11113|16|
Mittelstetten|BY|101|48250|11100|16|
Tschernitz|BB|321|51583|14617|16|
Bösdorf|SH|167|54140|10491|16|
Neckarzimmern|BW|226|49319|9133|16|
Oberbergkirchen|BY|221|48300|12383|16|
Greußenheim|BY|380|49817|9767|16|
Clausen|RP|335|49261|7677|16|
Lützow|MV|239|53653|11176|16|
Schönecken|RP|75|50159|6468|16|
Ummern|NI|108|52591|10432|16|
Böbrach|BY|59|48933|12883|16|n
Grafenwiesen|BY|47|49200|12883|16|
Letzlingen|ST|5|52446|11485|16|
Retzstadt|BY|200|49912|9882|16|
Völpke|ST|44|52139|11099|16|
Cornberg|HE|135|51042|9860|16|
Wippra|ST|206|51573|11275|16|
Sandesneben|SH|163|53683|10500|16|
Buchdorf|BY|65|48783|10833|16|
Buckow|BB|218|52566|14074|16|
Hahnheim|RP|204|49861|8237|16|
Klietz|ST|326|52668|12068|16|
Rastow|MV|193|53457|11431|16|
Kurort Oybin|SN|115|50841|14741|16|n
Wallhausen|RP|18|49883|7767|16|
Offenhausen|BY|242|49450|11413|16|
Gerdau|NI|344|52967|10417|16|
Pittenhart|BY|338|47977|12390|16|
Bevenrode|NI|108|52340|10577|16|n
Zscherben|ST|300|51336|11970|16|t
Marloffstein|BY|85|49618|11063|16|
Seggebruch|NI|306|52300|9095|16|
Brunnen|BY|1|48230|10973|16|n
Pfarrweisach|BY|127|50150|10733|16|
Wilsum|NI|111|52533|6850|16|
Altenthann|BY|275|49100|12300|16|
Neutrebbin|BB|218|52665|14228|16|
Brande-Hörnerkirchen|SH|166|53850|9717|16|
Rettenbach|BY|117|48459|10352|16|
Wipperdorf|TH|237|51456|10644|16|
Duggendorf|BY|275|49117|11917|16|
Weitenhagen|MV|354|54054|13410|16|
Neues Hochschulviertel|NI|38|52281|10544|16|t
Oberhof|TH|307|50704|10727|16|
Bayrischzell|BY|214|47674|12014|16|
Hiltpoltstein|BY|91|49661|11323|16|
Panker|SH|167|54333|10567|16|
Staudernheim|RP|18|49777|7689|16|
Ennetach|BW|316|48052|9320|16|n
Merkenbach|HE|178|50656|8295|16|n
Obermeitingen|BY|180|48147|10806|16|
Oberrotweil|BW|39|48090|7636|16|n
Schwalbach|HE|178|50497|8469|16|t
Stadtkyll|RP|356|50350|6533|16|
Zscherben|ST|300|51467|11871|16|
Haunsheim|BY|63|48600|10374|15|
Rottleberode|ST|206|51516|10947|15|
Freckenfeld|RP|106|49065|8114|15|
Wendisch Evern|NI|197|53217|10467|15|
Brey|RP|208|50272|7626|15|
Saal an der Saale|BY|290|50317|10358|15|
Südergellersen|NI|197|53217|10300|15|
Vestenbergsgreuth|BY|85|49688|10652|15|
Dachwig|TH|110|51078|10855|15|
Zappendorf|ST|300|51510|11795|15|
Schornsheim|RP|7|49846|8175|15|
Willanzheim|BY|156|49680|10232|15|
Lalling|BY|59|48845|13140|15|
Birlenbach|RP|284|50358|8003|15|
Mehltheuer|SN|353|50545|12037|15|
Neukamperfehn|NI|183|53336|7562|15|
Atzendorf|ST|305|51920|11599|15|
Beesenlaublingen|ST|305|51713|11697|15|
Stapelfeld|SH|172|53600|10217|15|
Wain|BW|29|48189|10021|15|
Altenmedingen|NI|344|53130|10602|15|
Groß Kiesow|MV|354|54013|13478|15|
Weibern|RP|0|50408|7147|15|
Erlabrunn|BY|380|49860|9844|15|
Laugna|BY|63|48533|10700|15|
Hurlach|BY|180|48118|10811|15|
Maierhöfen|BY|189|47650|10050|15|
Westensee|SH|168|54274|9896|15|
Wulfsen|NI|124|53300|10150|15|
Kasseedorf|SH|165|54167|10717|15|
Partenheim|RP|7|49884|8082|15|
Pfronstetten|BW|280|48276|9360|15|
Serrig|RP|340|49575|6574|15|
Altrich|RP|28|49957|6912|15|
Dattenberg|RP|235|50554|7294|15|
Wulkenzin|MV|209|53544|13169|15|
Hemslingen|NI|294|53083|9600|15|
Küllstedt|TH|73|51276|10280|15|
Kromsdorf|TH|364|51000|11367|15|
Oberstadion|BW|2|48186|9692|15|
Urbach-Überdorf|RP|235|50557|7587|15|n
Vrees|NI|79|52883|7767|15|
Zarpen|SH|172|53867|10517|15|
Heeßen|NI|306|52232|9096|15|
Schermen|ST|147|52232|11814|15|
Siersleben|ST|206|51604|11543|15|
Limbach|SN|353|50583|12250|15|
Ahlden (Aller)|NI|128|52760|9551|15|
Mitteleschenbach|BY|12|49212|10798|15|
Neualbenreuth|BY|337|49980|12444|15|
Neuenkirchen|NI|368|53232|8527|15|n
Deensen|NI|142|51860|9593|15|
Lübstorf|MV|239|53726|11415|15|n
Nonnenhorn|BY|189|47574|9610|15|
Glashütten|BY|24|49887|11449|15|
Adelshofen|BY|101|48183|11117|15|
Heinbockel|NI|323|53575|9326|15|
Neubörger|NI|79|52958|7448|15|
Sankt Englmar|BY|328|49003|12827|15|
Spornitz|MV|193|53408|11719|15|
Esthal|RP|16|49383|7983|15|
Hohenberg an der Eger|BY|378|50095|12220|15|
Mönchsroth|BY|12|49018|10359|15|
Oberreute|BY|189|47563|9944|15|
Barkelsby|SH|168|54500|9833|15|
Haßbergen|NI|236|52733|9233|15|
Jüchsen|TH|307|50480|10502|15|
Oppin|ST|300|51551|12033|15|
Schwenningen|BW|316|48100|9000|15|
Etzelwang|BY|9|49528|11586|15|
Grabenstetten|BW|280|48524|9462|15|
Pracht|RP|4|50760|7649|15|
Rantrum|SH|164|54441|9129|15|
Tauscha|SN|210|51267|13800|15|
Albaching|BY|291|48110|12111|15|
Bergen an der Dumme|NI|196|52891|10956|15|n
Thalheim|ST|11|51653|12228|15|
Winterhausen|BY|380|49707|10017|15|
Achtrup|SH|164|54790|9028|15|
Drübeck|ST|125|51858|10718|15|
Selzen|RP|204|49861|8255|15|
Oberndorf|NI|54|53750|9150|15|
Gingst|MV|355|54456|13257|15|
Obernheim|BW|381|48163|8861|15|
Roth|RP|4|50762|7700|15|
Beckedorf|NI|306|52350|9317|15|
Fürfeld|RP|18|49777|7893|15|
Bollendorf|RP|75|49853|6358|15|
Otterwisch|SN|184|51200|12617|15|
Strande|SH|168|54433|10167|15|
Mettenheim|RP|7|49740|8326|15|
Hohenwarsleben|ST|44|52179|11500|15|
Elstertrebnitz|SN|184|51150|12233|15|
Frose|ST|305|51796|11379|15|
Emkendorf|SH|168|54267|9850|15|
Tirpersdorf|SN|353|50433|12250|15|
Dexheim|RP|204|49847|8317|15|
Neuerburg|RP|28|50001|6948|15|n
Priesendorf|BY|21|49908|10712|15|
Wolmirsleben|ST|305|51950|11483|15|
Remlingen|BY|380|49805|9695|15|
Kleinsendelbach|BY|91|49596|11158|15|
Gremsdorf|BY|85|49695|10832|15|
Hiltenfingen|BY|14|48161|10718|15|
Leißling|ST|42|51183|11910|15|
Zwota|SN|353|50351|12422|15|
Werftpfuhl|BB|22|52660|13794|15|n
Basdahl|NI|294|53445|9000|15|
Großhennersdorf|SN|115|50986|14788|15|
Irsch|RP|340|49605|6596|15|
Oberlichtenau|SN|23|51219|13990|15|
Schneizlreuth|BY|25|47683|12800|15|
Wewelsfleth|SH|171|53850|9400|15|
Großlangheim|BY|156|49756|10241|15|
Rödelsee|BY|156|49728|10244|15|
Soderstorf|NI|197|53143|10148|15|
Stralendorf|MV|193|53575|11304|15|n
Tannenbergsthal/Vogtland|SN|353|50437|12458|15|
Thune|NI|108|52333|10510|15|n
Tännesberg|BY|233|49532|12328|15|
Breiholz|SH|168|54206|9524|15|
Neu Darchau|NI|196|53229|10885|15|
Seebach|BW|255|48576|8171|15|
Bell|RP|208|50383|7233|15|
Hartenstein|BY|242|49600|11517|15|
Mertloch|RP|208|50270|7308|15|
Deisenhausen|BY|117|48256|10327|15|
Paunzhausen|BY|96|48475|11565|15|
Süstedt|NI|62|52862|8922|15|
Kayna|ST|42|50994|12237|15|
Krummesse|SH|163|53783|10650|15|
Weingarten|RP|106|49260|8286|15|
Bullay|RP|51|50054|7137|15|
Pfakofen|BY|275|48858|12227|15|
Eppenbrunn|RP|335|49117|7567|15|
Hähnichen|SN|115|51365|14861|15|
Poxdorf|BY|21|49936|11122|15|n
Sonnen|BY|263|48683|13717|15|
Berg|RP|0|50555|6949|15|
Dranske|MV|355|54631|13228|15|
Bell|RP|282|50061|7415|15|
Görzke|BB|269|52172|12375|15|
Riestedt|ST|206|51495|11360|15|
Steeden|HE|188|50415|8127|15|n
Böttingen|BW|341|48100|8800|15|
Lauenhagen|NI|306|52356|9206|15|
Friesenried|BY|259|47875|10535|15|
Niedermohr|RP|148|49459|7470|15|
Günzach|BY|259|47825|10436|15|
Rammenau|SN|23|51150|14133|15|
Langeneichstädt|ST|300|51345|11743|15|
Schopp|RP|148|49350|7683|15|
Wiemersdorf|SH|170|53958|9903|15|
Geusa|ST|300|51339|11944|15|
Löf|RP|208|50233|7433|15|
Trossin|SN|238|51617|12817|15|
Maring-Noviand|RP|28|49933|7000|15|
Queis|ST|300|51476|12135|15|
Simmern|RP|369|50389|7674|15|
Ascha|BY|328|49000|12633|15|
Rühme - Lincolnsdlg.|NI|38|52307|10520|15|t
Dedelstorf|NI|108|52700|10500|15|
Untrasried|BY|259|47833|10383|15|
Bennstedt|ST|300|51482|11826|15|
Daisendorf|BW|33|47713|9268|15|
Großbodungen|TH|73|51476|10481|15|
Kleinschmalkalden|TH|307|50796|10475|15|
Merxheim|RP|18|49793|7560|15|
Treia|SH|169|54500|9317|15|
Seelingstädt|TH|112|50773|12244|15|
Freudenburg|RP|340|49544|6533|15|
Friedersdorf|SN|115|51024|14562|15|
Hohenfurch|BY|362|47850|10900|15|
Ostenfeld|SH|164|54464|9234|15|
Sankt Goarshausen|RP|284|50158|7714|15|
Klitten|SN|115|51351|14605|15|
Leubnitz|SN|383|50723|12357|15|
Wasserleben|ST|125|51921|10757|15|
Teugn|BY|153|48893|12012|15|
Georgenberg|BY|233|49703|12421|15|
Gielow|MV|209|53698|12745|15|
Wolfsegg|BY|275|49107|11978|15|
Sukow|MV|193|53544|11562|15|
Apfelstädt|TH|110|50902|10890|15|
Crinitz|BB|76|51733|13767|15|
Stubenberg|BY|296|48317|13083|15|
Eisenburg|BY|348|48014|10209|15|n
Gremersdorf|SH|165|54333|10933|15|
Gundremmingen|BY|117|48500|10400|15|
Langballig|SH|169|54800|9633|15|
Wieda|NI|116|51634|10587|15|
Hilbersdorf|SN|48|50854|12948|15|n
Jagsthausen|BW|131|49311|9468|15|
Ladelund|SH|164|54841|9021|15|
Martinhagen|HE|150|51287|9286|15|n
Friedelsheim|RP|16|49447|8223|14|
Wincheringen|RP|340|49609|6426|14|
Adelzhausen|BY|1|48357|11138|14|
Blomberg|NI|374|53577|7558|14|
Mönchsdeggingen|BY|65|48776|10580|14|
Langenmosen|BY|228|48607|11214|14|
Schwarzhofen|BY|310|49378|12345|14|
Weißenborn-Lüderode|TH|73|51532|10419|14|
Kadenbach|RP|369|50383|7733|14|
Rümmingen|BW|194|47641|7642|14|
Schaufling|BY|59|48850|13067|14|
Tülau|NI|108|52576|10878|14|
Gillenfeld|RP|356|50128|6904|14|
Pechbrunn|BY|337|49967|12167|14|
Schwaförden|NI|62|52738|8830|14|
Klein Rönnau|SH|170|53967|10317|14|
Niemberg|ST|300|51550|12091|14|
Kirchworbis|TH|73|51411|10396|14|
Dersum|NI|79|52961|7274|14|
Langenorla|TH|299|50741|11580|14|
Bechtolsheim|RP|7|49804|8194|14|
Kessin|MV|209|53729|13308|14|n
Rohrenfels|BY|228|48686|11156|14|
Sierksdorf|SH|165|54067|10767|14|
Westendorf|BY|14|48572|10840|14|
Haidmühle|BY|98|48826|13776|14|
Kottgeisering|BY|101|48117|11133|14|
Schnega|NI|196|52891|10892|14|
Uchtspringe|ST|326|52540|11600|14|
Freienwill|SH|169|54728|9494|14|
Hainsfarth|BY|65|48958|10625|14|
Plötzkau|ST|305|51750|11683|14|
Ölper|NI|38|52286|10499|14|t
Estorf|NI|323|53576|9203|14|
Destedt|NI|375|52238|10711|14|n
Weißkeißel|SN|115|51494|14715|14|
Burgpreppach|BY|127|50142|10650|14|
Jesenwang|BY|101|48167|11133|14|
Oberschweinbach|BY|101|48238|11156|14|
Ayl|RP|340|49633|6550|14|
Baalberge|ST|305|51765|11799|14|
Schönstedt|TH|347|51120|10577|14|
Teicha|ST|300|51559|11955|14|
Gönnheim|RP|16|49448|8239|14|
Schwenningen|BY|63|48650|10650|14|
Hohenwarthe|ST|147|52230|11715|14|
Reichenbach-Steegen|RP|148|49500|7550|14|
Büsingen am Hochrhein|BW|159|47696|8688|14|
Winklarn|BY|310|49427|12480|14|
Dellfeld|RP|335|49234|7474|14|
Gräfenhain|TH|110|50817|10700|14|
Lehmkuhlen|SH|167|54233|10367|14|
Schweigen-Rechtenbach|RP|334|49053|7956|14|
Seulingen|NI|116|51541|10163|14|
Gammelsdorf|BY|96|48550|11950|14|
Schirnding|BY|378|50082|12227|14|
Lehmen|RP|208|50283|7450|14|
Luisenthal|TH|110|50783|10733|14|
Jungingen|BW|381|48328|9041|14|
Wülfershausen an der Saale|BY|290|50332|10341|14|
Ermlitz|ST|300|51392|12160|14|n
Drangstedt|NI|54|53614|8756|14|
Mühlanger|ST|373|51850|12750|14|
Kluse|NI|79|52936|7341|14|
Wendisch Rietz|BB|249|52216|14008|14|
Burgwindheim|BY|21|49827|10596|14|
Nennslingen|BY|365|49047|11130|14|
Niederdorla|TH|347|51160|10448|14|
Lutzerath|RP|51|50127|7007|14|
Münchsteinach|BY|232|49639|10595|14|
Hartmannsdorf|SN|383|50758|12427|14|n
Lassan|MV|354|53949|13852|14|
Niederneisen|RP|284|50333|8050|14|
Roigheim|BW|131|49365|9340|14|
Waabs|SH|168|54533|9983|14|
Bösenbrunn|SN|353|50397|12100|14|
Dennheritz|SN|383|50814|12465|14|
Leiwen|RP|340|49817|6883|14|
Garstedt|NI|124|53285|10161|14|
Gräfendorf|BY|200|50123|9740|14|
Niederbreitbach|RP|235|50530|7421|14|
Salgen|BY|348|48131|10479|14|
Schloßvippach|TH|333|51105|11145|14|
Abtsdorf|ST|373|51890|12725|14|
Finsterbergen|TH|110|50835|10589|14|
Seibersbach|RP|18|49967|7717|14|
Weyerbusch|RP|4|50717|7550|14|
Aislingen|BY|63|48506|10458|14|
Eddelak|SH|161|53950|9150|14|
Uichteritz|ST|42|51206|11922|14|
Langenhahn|RP|369|50583|7917|14|
Mehrstetten|BW|280|48376|9566|14|
Obersöchering|BY|362|47733|11217|14|
Wendelsheim|RP|7|49767|8000|14|
Thür|RP|208|50357|7277|14|
Küsten|NI|196|52978|11062|14|
Ruppertsweiler|RP|335|49197|7690|14|
Sterup|SH|169|54726|9736|14|
Hilgert|RP|369|50456|7687|14|
Mötzing|BY|275|48894|12374|14|
Borgstedt|SH|168|54333|9710|14|
Sielenbach|BY|1|48400|11167|14|
Wallgau|BY|103|47517|11283|14|
Witzhave|SH|172|53567|10333|14|
Bollingstedt|SH|169|54592|9417|14|
Ernsgaden|BY|265|48733|11583|14|
Gossersweiler-Stein|RP|334|49150|7933|14|
Kirchlauter|BY|127|50044|10718|14|
Steinbergkirche|SH|169|54755|9761|14|
Störnstein|BY|233|49732|12206|14|
Wackerow|MV|209|53677|12982|14|n
Wiesthal|BY|200|50033|9433|14|
Wört|BW|258|49030|10272|14|
Otter|NI|124|53240|9742|14|
Sankt Leonhard am Wonneberg|BY|338|47915|12719|14|n
Todtenweis|BY|1|48517|10929|14|
Saal|MV|355|54310|12499|14|
Großenstein|TH|112|50900|12200|14|
Missen-Wilhams|BY|243|47600|10117|14|
Pfofeld|BY|365|49106|10837|14|
Norheim|RP|18|49811|7815|14|
Buttlar|TH|360|50758|9953|14|
Blankenheim|ST|206|51507|11429|14|
Hirschfeld|BB|76|51383|13617|14|
Emersacker|BY|14|48490|10674|14|
Heiligenroth|RP|369|50450|7867|14|
Kottweiler-Schwanden|RP|148|49483|7533|14|
Rümmelsheim/Burg Layen|RP|18|49933|7860|14|
Unterammergau|BY|103|47617|11027|14|
Weißandt-Gölzau|ST|11|51671|12073|14|
Sohland am Rotstein|SN|115|51116|14784|14|
Veckenstedt|ST|125|51901|10732|14|
Weiltingen|BY|12|49039|10450|14|
Borkwalde|BB|269|52250|12833|14|
Eldena|MV|193|53232|11418|14|
Rothenstein|TH|298|50850|11600|14|
Sommerach|BY|156|49829|10208|14|
Tucheim|ST|147|52289|12184|14|
Nohra|TH|364|50961|11260|14|
Inning am Holz|BY|82|48347|12075|14|
Richtenberg|MV|355|54201|12894|14|
Waake|NI|116|51556|10057|14|
Kleinaitingen|BY|14|48218|10869|14|
Borstel|NI|62|52670|8969|14|
Emmering|BY|72|47998|12056|14|
Malliß|MV|193|53211|11327|14|
Gammelshausen|BW|114|48640|9651|14|
Dibbesdorf|NI|132|52301|10602|14|n
Oberschwarzach|BY|312|49860|10410|14|
Dahlenwarsleben|ST|44|52195|11537|14|
Geslau|BY|12|49366|10315|14|
Grattersdorf|BY|59|48804|13154|14|
Außernzell|BY|59|48724|13203|14|
Breitbrunn|BY|291|48043|12154|14|n
Ebertsheim|RP|16|49568|8109|14|
Nottensdorf|NI|323|53483|9600|14|
Wittnau|BW|39|47950|7817|14|
Evessen|NI|375|52189|10711|14|
Zurow|MV|239|53864|11614|14|
Dabel|MV|193|53661|11900|14|
Dümmer|MV|193|53576|11205|14|
Niederschönenfeld|BY|65|48717|10933|14|
Busenberg|RP|335|49130|7829|14|
Lübow|MV|239|53853|11524|14|
Trinwillershagen|MV|355|54250|12623|14|
Nahrendorf|NI|197|53174|10814|14|
Fraueneuharting|BY|72|48039|12048|14|n
Ruppertsberg|RP|16|49400|8196|14|
Wechingen|BY|65|48892|10613|14|
Borne|ST|305|51949|11559|14|
Hattenhofen|BY|101|48222|11116|14|
Bubesheim|BY|117|48433|10250|14|
Hasloch|BY|200|49792|9494|14|
Mielkendorf|SH|168|54283|10050|14|
Rattiszell|BY|328|49026|12659|14|
Buttelstedt|TH|364|51076|11344|14|
Kunreuth|BY|174|50233|11531|14|n
Perkam|BY|328|48855|12440|14|
Altenkirchen|RP|175|49443|7321|14|
Aufseß|BY|24|49884|11227|14|
Hohenpolding|BY|82|48383|12133|14|
Wimmelburg|ST|206|51521|11507|14|
Golzow|BB|269|52276|12600|14|
Großweil|BY|103|47676|11301|14|
Mehlmeisel|BY|24|49974|11862|14|
Malborn|RP|28|49717|6983|14|
Altdorf|BW|88|48594|9272|14|
Kastl|BY|337|49833|11900|14|
Kasbach-Ohlenberg|RP|235|50583|7267|14|
Trabitz|BY|233|49800|11900|14|
Kirchenpingarten|BY|24|49933|11783|14|
Karbach|BY|200|49867|9638|14|
Weselberg|RP|335|49337|7608|14|
Klotten|RP|51|50167|7200|14|
Stolberg (Harz)|ST|206|51574|10956|14|
Britten|SL|212|49521|6676|14|n
Groß Ammensleben|ST|44|52233|11522|14|
Hüttisheim|BW|2|48280|9942|14|
Stöckse|NI|236|52641|9340|14|
Laudenbach|BY|215|49746|9176|13|
Üxheim|RP|356|50350|6750|13|
Köngernheim|RP|204|49846|8247|13|
Schwarza|TH|364|50854|11324|13|n
Wesseln|SH|161|54210|9076|13|
Mariaposching|BY|328|48833|12800|13|
Steinhorst|NI|108|52683|10400|13|
Hammerbrücke|SN|353|50435|12415|13|
Pölzig|TH|112|50950|12200|13|
Brockel|NI|294|53100|9517|13|
Bruckberg|BY|12|49360|10699|13|
Appenheim|RP|204|49930|8033|13|
Gutenstetten|BY|232|49617|10633|13|
Großniedesheim|RP|286|49575|8312|13|
Kellmünz|BY|227|48122|10128|13|
Niederwerth|RP|208|50400|7617|13|
Wittmar|NI|375|52130|10640|13|
Lachen|BY|348|47946|10239|13|
Gartow|NI|196|53025|11462|13|
Weng|BY|181|48659|12369|13|
Wallerfing|BY|59|48684|12880|13|
Apollensdorf|ST|373|51876|12550|13|n
Stapelburg|ST|125|51901|10662|13|
Erbes-Büdesheim|RP|7|49754|8031|13|
Lintig|NI|54|53603|8879|13|
Mehren|RP|356|50183|6883|13|
Ahsen-Oetzen|NI|350|52959|9079|13|n
Landsberied|BY|101|48167|11167|13|
Wittorf|NI|197|53333|10383|13|
Wittorf|NI|294|53012|9517|13|n
Döllnitz|ST|300|51408|12028|13|n
Grünhainichen|SN|86|50767|13154|13|
Langen|NI|79|52540|7467|13|
Leupoldsgrün|BY|140|50300|11800|13|
Marktoffingen|BY|65|48926|10471|13|
Stallwang|BY|181|48558|12231|13|n
Weißdorf|BY|140|50183|11850|13|
Wiesenau|BB|249|52231|14591|13|
Horstedt|NI|294|53183|9233|13|
Angern|ST|44|52350|11733|13|
Kakenstorf|NI|124|53303|9763|13|
Goßwitz|TH|301|50635|11477|13|
Lindau|SH|168|54383|9900|13|
Großschweidnitz|SN|115|51069|14643|13|
Niederdorf|SN|86|50726|12786|13|
Wiedergeltingen|BY|348|48040|10674|13|
Lengenwang|BY|259|47700|10600|13|
Viereck|MV|354|53549|14040|13|
Ebnath|BY|337|49950|11933|13|
Stadensen|NI|344|52876|10556|13|
Fünfstetten|BY|65|48832|10765|13|
Meuselbach-Schwarzmühle|TH|301|50572|11091|13|
Seybothenreuth|BY|24|49894|11705|13|
Königsfeld|BY|21|49946|11165|13|
Langwedel|SH|168|54210|9928|13|
Markt Berolzheim|BY|365|49010|10845|13|
Unteregg|BY|348|47967|10467|13|
Wusterhusen|MV|354|54113|13616|13|
Beiersdorf|SN|115|51074|14538|13|
Greiling|BY|19|47767|11617|13|
Thüngen|BY|200|49941|9859|13|
Herschweiler-Pettersheim|RP|175|49483|7350|13|
Meddersheim|RP|18|49776|7617|13|
Schönbach|SN|115|51067|14567|13|
Trebitz|ST|300|51586|11920|13|n
Varrel|NI|62|52622|8733|13|
Liebstadt|SN|332|50864|13857|13|
Mickhausen|BY|14|48242|10640|13|
Neubrück|NI|108|52371|10418|13|n
Schwabstedt|SH|164|54397|9186|13|
Osterfeld|ST|42|51080|11930|13|
Schönau|BY|200|50076|9722|13|n
Stetten|BY|348|48024|10445|13|
Grünenbach|BY|189|47629|10008|13|
Kropstädt|ST|373|51963|12746|13|
Pennigsehl|NI|236|52642|9026|13|
Borstendorf|SN|86|50773|13179|13|
Neukirchen|SH|164|54867|8733|13|
Ötzingen|RP|369|50500|7833|13|
Düngenheim|RP|51|50261|7165|13|
Lauben|BY|348|48059|10290|13|
Effelder|TH|73|51240|10248|13|
Dettum|NI|375|52172|10668|13|
Sankelmark|SH|169|54718|9423|13|
Wittenhagen|MV|355|54184|13071|13|
Hamberge|SH|172|53833|10583|13|
Schraplau|ST|300|51438|11668|13|
Niedermurach|BY|310|49450|12376|13|
Buch am Buchrain|BY|82|48215|11995|13|
Dreis|RP|28|49941|6818|13|
Groß Nemerow|MV|209|53473|13225|13|
Gstadt am Chiemsee|BY|291|47884|12418|13|
Eichigt|SN|353|50350|12167|13|
Dausenau|RP|284|50333|7767|13|
Mödingen|BY|63|48643|10432|13|
Wildenberg|BY|153|48730|11898|13|
Attenhofen|BY|153|48651|11848|13|
Baisweil|BY|259|47944|10540|13|
Friedenfels|BY|337|49883|12101|13|
Osterspai|RP|284|50244|7612|13|
Wurmsham|BY|181|48350|12333|13|
Didderse|NI|108|52380|10403|13|
Urspringen|BY|200|49902|9671|13|
Ziesendorf|MV|292|53994|12039|13|
Siedenburg|NI|62|52693|8940|13|
Steimel|RP|235|50617|7633|13|
Wiltingen|RP|340|49659|6593|13|
Trautskirchen|BY|232|49458|10594|13|
Glindenberg|ST|44|52239|11684|13|
Ramerberg|BY|291|48018|12145|13|
Irsee|BY|259|47908|10572|13|
Kosel|SH|168|54506|9756|13|
Reimlingen|BY|65|48817|10517|13|
Steinbach|TH|360|50833|10364|13|
Quern|SH|169|54750|9717|13|
Schwabsoien|BY|362|47833|10833|13|
Kuddewörde|SH|163|53583|10400|13|
Hagnau am Bodensee|BW|33|47677|9318|13|
Radis|ST|373|51752|12514|13|
Wallmerod|RP|369|50483|7950|13|
Häusern|BW|358|47750|8167|13|
Niederrieden|BY|348|48058|10183|13|
Bausendorf|RP|28|50017|7000|13|
Dobien|ST|373|51905|12611|13|n
Reinstorf|NI|197|53234|10573|13|
Trulben|RP|335|49139|7544|13|
Absberg|BY|365|49144|10881|13|
Klausen|RP|28|49900|6883|13|
Kretzschau|ST|42|51050|12067|13|
Wöhrden|SH|161|54167|9000|13|
Bensdorf|BB|269|52417|12333|13|
Kirchwalsede|NI|294|53017|9400|13|
Klettbach|TH|364|50917|11150|13|
Oßmanstedt|TH|364|51018|11428|13|n
Schillingen|RP|340|49633|6783|13|
Seebergen|TH|110|50921|10799|13|
Helgoland|SH|166|54181|7886|13|
Moosach|BY|72|48032|11875|13|
Niedertaufkirchen|BY|221|48333|12550|13|
Fachbach|RP|284|50333|7683|13|
Gondershausen|RP|282|50150|7500|13|
Kolbingen|BW|341|48052|8890|13|
Marktgraitz|BY|187|50184|11194|13|
Holtsee|SH|168|54400|9850|13|
Erxleben|ST|44|52218|11242|13|
Kalkhorst|MV|239|53970|11045|13|
Wellen|ST|44|52145|11441|13|
Neustadt am Main|BY|200|49930|9568|13|
Paulinenaue|BB|126|52677|12711|13|
Udenheim|RP|7|49865|8172|13|
Binswangen|BY|63|48558|10642|13|
Orenhofen|RP|75|49900|6650|13|
Padenstedt|SH|168|54050|9917|13|
Hauptstuhl|RP|148|49400|7483|13|
Oppurg|TH|299|50711|11653|13|
Anhausen|RP|235|50500|7550|13|
Hennweiler|RP|18|49817|7433|13|
Holzdorf|ST|373|51779|13128|13|
Irrel|RP|75|49845|6457|13|
Amberg|BY|348|48067|10683|13|
Fürstenberg|NI|142|51733|9400|13|
Gemünden|RP|282|49894|7478|13|
Manderscheid|RP|28|50097|6810|13|
Unterdießen|BY|180|47983|10833|13|
Gütenbach|BW|311|48050|8150|13|
Sankt Gangloff|TH|298|50855|11894|13|
Schnürpflingen|BW|2|48273|9993|13|
Stolpe|SH|167|54133|10217|13|
Altenbüren|NW|138|51386|8506|13|n
Auhagen|NI|306|52398|9292|13|
Bächingen an der Brenz|BY|63|48546|10313|13|
Kienberg|BY|338|48035|12463|13|
Bredenbek|SH|168|54322|9873|13|
Gössenheim|BY|200|50017|9783|13|
Bayerisch Eisenstein|BY|274|49117|13200|13|
Goldbeck|ST|326|52717|11861|13|
Vaale|SH|171|54000|9383|13|
Großgoltern|NI|276|52333|9501|13|n
Hundeshagen|TH|73|51433|10283|13|
Niederstriegis|SN|217|51082|13149|13|
Porschdorf|SN|332|50942|14127|13|
Hamdorf|SH|168|54225|9519|13|
Untermaßfeld|TH|307|50533|10417|13|
Brandshagen|MV|355|54239|13169|13|
Hellenhahn-Schellenberg|RP|369|50613|8026|13|
Oberscheinfeld|BY|232|49708|10434|13|
Pielenhofen|BY|275|49072|11957|13|
Schöfweg|BY|98|48839|13229|13|
Waldsieversdorf|BB|218|52542|14070|13|
Gommersheim|RP|334|49291|8266|13|
Sprakensehl|NI|108|52767|10492|13|
Au|BW|39|47950|7833|13|
Georgsdorf|NI|111|52567|7083|13|
Wustrow|MV|209|53478|13156|13|n
Altenbuch|BY|215|49829|9401|13|
Binau|BW|226|49368|9058|13|
Brunn|BY|310|49236|12192|13|n
Cochstedt|ST|305|51882|11411|13|
Grönwohld|SH|172|53642|10408|13|
Hörselgau|TH|110|50920|10584|13|
Steinheid|TH|319|50465|11083|13|
Weißenborn|TH|298|50924|11880|13|
Groß Düben|SN|115|51567|14567|13|
Offenbach-Hundheim|RP|175|49617|7551|13|
Pfaffen-Schwabenheim|RP|18|49850|7950|13|
Pretzier|ST|5|52832|11261|13|
Ifta|TH|360|51067|10183|13|
Seck|RP|369|50577|8050|13|
Radegast|ST|11|51656|12095|13|
Steinsfeld|BY|12|49417|10217|13|
Gersdorf|SN|217|51112|12939|13|
Rieden|RP|208|50400|7183|13|
Rittersdorf|RP|75|50000|6500|13|
Taufkirchen|BY|221|48150|12450|13|
Volkstedt|ST|206|51563|11557|13|
Hüffelsheim|RP|18|49817|7800|13|
Ellerhoop|SH|166|53726|9769|13|
Schönberg|SH|163|53683|10427|13|
Rammingen|BW|2|48518|10172|13|
Selent|SH|167|54289|10427|13|
Bornheim|RP|334|49222|8163|13|
Stettfeld|BY|127|49971|10722|13|
Altefähr|MV|355|54330|13126|13|
Demen|MV|193|53630|11766|13|
Halsenbach|RP|282|50172|7557|13|
Monzelfeld|RP|28|49892|7073|13|
Alt - Lehndorf|NI|38|52269|10480|13|t
Bühren|NI|49|52806|8219|13|n
Bütthard|BY|380|49599|9880|13|
Birresborn|RP|356|50183|6633|12|
Eggenthal|BY|259|47917|10517|12|
Hirschbach|BY|9|49550|11533|12|
Leuchtenberg|BY|233|49597|12258|12|
Tutow|MV|354|53916|13248|12|
Walchum|NI|79|52927|7283|12|
Großkmehlen|BB|247|51379|13725|12|
Reichardtswerben|ST|42|51248|11954|12|
Biburg|BY|153|48791|11857|12|
Hipstedt|NI|294|53483|8967|12|
Ottenstein|NI|142|51947|9407|12|
Drelsdorf|SH|164|54606|9044|12|
Görzig|ST|11|51664|11998|12|
Höchheim|BY|290|50367|10450|12|
Kleinmaischeid|RP|235|50513|7608|12|
Schochwitz|ST|300|51532|11755|12|
Klein Gusborn|NI|196|53083|11193|12|n
Unseburg|ST|305|51933|11513|12|
Breitenthal|BY|117|48238|10300|12|
Kirchdorf|BY|221|48175|12196|12|
Lüder|NI|344|52809|10666|12|
Sulzfeld am Main|BY|156|49707|10132|12|
Westerhorn|SH|166|53857|9680|12|
Weigendorf|BY|9|49498|11569|12|
Wolferode|ST|206|51506|11513|12|
Holzhausen an der Haide|RP|284|50219|7910|12|
Stelzenberg|RP|148|49378|7738|12|
Zusamaltheim|BY|63|48531|10636|12|
Etzbach|RP|4|50778|7688|12|
Frickenhausen am Main|BY|380|49671|10093|12|
Gülzow|SH|163|53450|10500|12|
Rümpel|SH|172|53783|10350|12|
Beesenstedt|ST|300|51568|11733|12|
Frankenheim|TH|307|50544|10068|12|
Heustreu|BY|290|50355|10261|12|
Hirschfeld|SN|383|50624|12457|12|
Siefersheim|RP|7|49800|7950|12|
Sulzdorf|BY|380|49650|9904|12|n
Enzklösterle|BW|45|48666|8471|12|
Hetzles|BY|91|49633|11133|12|
Geismar|TH|73|51232|10166|12|
Groß Miltzow|MV|209|53536|13594|12|
Malching|BY|263|48312|13188|12|
Hof|RP|369|50667|8017|12|
Tarnow|MV|292|53779|12018|12|
Brücken|RP|31|49633|7117|12|
Kirchhaslach|BY|348|48150|10310|12|
Königshain|SN|115|51183|14867|12|
Orlamünde|TH|298|50775|11519|12|
Sonneborn|TH|110|50993|10592|12|
Tannenberg|SN|86|50607|12938|12|
Tiddische|NI|108|52517|10800|12|
Villenbach|BY|63|48509|10615|12|
Großthiemig|BB|76|51383|13667|12|
Neuhaus an der Oste|NI|54|53800|9034|12|
Obermaßfeld-Grimmenthal|TH|307|50529|10440|12|
Pöhla|SN|86|50511|12819|12|
Roskow|BB|269|52472|12719|12|
Ostseebad Göhren|MV|355|54341|13738|12|n
Bartenshagen-Parkentin|MV|292|54081|11978|12|
Egglkofen|BY|221|48400|12450|12|
Jerxheim|NI|132|52082|10898|12|
Oldenswort|SH|164|54372|8940|12|
Thierstein|BY|378|50106|12102|12|
Barenburg|NI|62|52620|8800|12|
Reuth|BY|24|49990|11695|12|n
Arzfeld|RP|75|50090|6271|12|
Fürthen|RP|4|50783|7667|12|
Hetlingen|SH|166|53607|9637|12|
Nanzdietschweiler|RP|175|49450|7450|12|
Mücka|SN|115|51317|14700|12|
Oberotterbach|RP|334|49070|7970|12|
Bobitz|MV|239|53804|11359|12|
Neustadt/Vogtland|SN|353|50461|12332|12|
Tappenbeck|NI|108|52471|10741|12|
Wittelshofen|BY|12|49061|10481|12|
Züssow|MV|354|53977|13549|12|
Tautenhain|TH|298|50925|11919|12|
Merzalben|RP|335|49245|7731|12|
Peißen|ST|305|51744|11758|12|
Kohlberg|BY|233|49591|12020|12|
Görisried|BY|259|47707|10510|12|
Höttingen|BY|365|49063|11005|12|
Palzem|RP|340|49567|6367|12|
Thomasburg|NI|197|53233|10667|12|
Wiek|MV|355|54620|13289|12|
Wilhelmsdorf|BY|232|49564|10737|12|
Carlow|MV|239|53759|10938|12|
Forchheim|BW|78|48167|7700|12|
Hornstorf|MV|239|53910|11532|12|
Klein Rogahn|MV|193|53605|11346|12|
Obermarchtal|BW|2|48233|9572|12|
Oberostendorf|BY|259|47944|10743|12|
Gotteszell|BY|274|48967|12967|12|
Ebernhahn|RP|369|50473|7770|12|
Eppelsheim|RP|7|49706|8165|12|
Dobbertin|MV|193|53623|12075|12|
Münchweiler an der Alsenz|RP|66|49550|7883|12|
Stadelhofen|BY|21|50003|11198|12|
Löbichau|TH|3|50894|12264|12|
Neuwittenbek|SH|168|54367|10017|12|
Waldstetten|BY|117|48348|10294|12|
Balzhausen|BY|117|48242|10494|12|
Burgsalach|BY|365|49033|11098|12|
Girod|RP|369|50450|7917|12|
Wenzendorf|NI|124|53350|9772|12|
Brunn|MV|209|53671|13370|12|
Theisseil|BY|233|49690|12227|12|
Wallmenroth|RP|4|50800|7833|12|
Rühme - Vorwerksdlg.|NI|38|52296|10523|12|t
Sankt Julian|RP|175|49617|7517|12|
Dobersdorf|SH|167|54319|10280|12|
Burow|MV|209|53774|13273|12|
Rügland|BY|12|49400|10583|12|
Sustrum|NI|79|52917|7283|12|
Unterleinleiter|BY|91|49823|11189|12|
Kirchseelte|NI|252|52950|8683|12|
Neu Zauche|BB|56|51928|14088|12|
Dingolshausen|BY|312|49907|10390|12|
Rheden|NI|137|52058|9787|12|
Dorfhain|SN|332|50933|13567|12|
Gadheim|BY|380|49846|9906|12|n
Bahrenborstel|NI|62|52570|8809|12|
Hemsbünde|NI|294|53090|9473|12|
Höheinöd|RP|335|49290|7607|12|
Kemnitz|MV|354|54077|13535|12|
Niederroßla|TH|364|51033|11483|12|
Heudeber|ST|125|51902|10843|12|
Neuhütten|BY|200|50000|9417|12|
Tollwitz|ST|300|51286|12097|12|
Braschwitz|ST|300|51523|12059|12|
Dreetz|BB|261|52803|12460|12|
Hagenbüchach|BY|232|49533|10767|12|
Marxen|NI|124|53312|10004|12|
Oederquart|NI|323|53803|9237|12|
Sachsenkam|BY|19|47805|11644|12|
Schwarzenborn|HE|309|50910|9447|12|
Welle|NI|124|53240|9802|12|
Dünsen|NI|252|52928|8642|12|
Edderitz|ST|11|51699|11937|12|
Erfweiler|RP|335|49157|7812|12|
Keitum|SH|164|54893|8371|12|n
Kleiner Grasbrook|HH|121|53531|9994|12|t
Melbach|HE|370|50379|8809|12|n
Stäbelow|MV|292|54041|12023|12|
Weidenstetten|BW|2|48552|9996|12|
Berlingerode|TH|73|51458|10238|12|
Gestratz|BY|189|47650|9983|12|
Neuenkirchen|MV|209|53597|13369|12|
Oberrieden|BY|348|48089|10426|12|
Döllstädt|TH|110|51083|10817|12|
Geroldshausen|BY|380|49684|9902|12|
Gutenberg|ST|300|51547|11972|12|
Aichelberg|BW|114|48636|9564|12|
Wildsteig|BY|362|47702|10938|12|
Gesees|BY|24|50032|11666|12|n
Maihingen|BY|65|48928|10499|12|
Kleinfurra|TH|237|51416|10764|12|
Wingerode|TH|73|51390|10240|12|
Pollhagen|NI|306|52385|9188|12|
Wollbach|BY|290|50367|10233|12|
Burk|BY|12|49133|10479|12|
Heimbach|RP|208|50450|7533|12|t
Nebelschütz|SN|23|51262|14158|12|
Erlbach|BY|6|48300|12783|12|
Eyendorf|NI|124|53200|10150|12|
Guderhandviertel|NI|323|53549|9610|12|
Hunding|BY|59|48842|13177|12|
Angersdorf|ST|300|51460|11907|12|
Ehlscheid|RP|235|50514|7466|12|
Hawangen|BY|348|47967|10267|12|
Pluwig|RP|340|49690|6712|12|
Deuben|ST|42|51110|12073|12|
Flöthe|NI|375|52083|10483|12|
Breddorf|NI|294|53293|9081|12|
Elgersburg|TH|144|50706|10853|12|
Ilbesheim bei Landau in der Pfalz|RP|334|49183|8054|12|
Mellingen|TH|364|50941|11396|12|
Ahnsen|NI|306|52255|9101|12|
Blowatz|MV|239|53990|11534|12|
Farnstädt|ST|300|51433|11567|12|
Hochdonn|SH|161|54027|9276|12|
Longuich|RP|340|49808|6768|12|
Barnstädt|ST|300|51344|11637|12|
Linden|RP|148|49350|7650|12|
Zorge|NI|116|51633|10633|12|
Granschütz|ST|42|51184|12052|12|
Ahrbrück|RP|0|50482|6988|12|
Falkenberg|BE|27|52568|13546|12|t
Höslwang|BY|291|47954|12329|12|
Niederbergkirchen|BY|221|48317|12500|12|
Oberwiera|SN|383|50889|12544|12|
Frankenstein|SN|217|50901|13209|12|
Bonstetten|BY|14|48440|10705|12|
Hitzhusen|SH|170|53924|9853|12|
Höchstädt bei Thiersheim|BY|378|50102|12087|12|n
Perach|BY|6|48267|12767|12|
Eggersdorf|ST|305|51976|11710|12|
Rieden|BY|259|47950|10650|12|
Sommerkahl|BY|13|50070|9257|12|
Heere|NI|375|52067|10250|12|
Neu-Pattern|NW|70|50888|6277|12|n
Jürgenshagen|MV|292|53954|11897|12|
Kasel|RP|340|49762|6732|12|
Kirchheim|TH|144|50883|11017|12|
Uthleben|TH|237|51449|10838|12|
Wonsees|BY|174|49976|11300|12|
Schmiedefeld|TH|301|50533|11217|12|
Spabrücken|RP|18|49900|7717|12|
Gangloffsömmern|TH|333|51189|10943|12|
Gattendorf|BY|140|50322|11998|12|
Sippersfeld|RP|66|49550|7933|12|
Güster|SH|163|53538|10676|12|
Räckelwitz|SN|23|51257|14224|12|
Rosenow|MV|209|53630|13038|12|
Westheim|BY|365|49000|10667|12|
Wulfen|ST|11|51819|11931|12|
Schonstett|BY|291|47983|12250|12|
Ustersbach|BY|14|48317|10650|12|
Bliesdorf|BB|218|52693|14160|12|
Bruck|BY|72|48021|11908|12|
Dürrhennersdorf|SN|115|51049|14604|12|
Friemar|TH|110|50977|10788|12|
Jördenstorf|MV|292|53878|12616|12|
Prosselsheim|BY|380|49863|10127|12|
Gersten|NI|79|52583|7517|12|
Ramsthal|BY|17|50140|10068|12|
Waldkirchen|SN|353|50597|12380|12|n
Bucha|TH|298|50883|11517|12|
Oldendorf|SH|171|53953|9459|12|
Bockenau|RP|18|49833|7683|12|
Dölbau|ST|300|51467|12057|12|
Rannungen|BY|17|50165|10205|12|
Weiten|SL|212|49530|6541|12|n
Bruttig-Fankel|RP|51|50133|7233|12|
Eickendorf|ST|305|51948|11675|12|
Erpolzheim|RP|16|49489|8225|12|
Ilberstedt|ST|305|51800|11667|12|
Lindau|ST|11|52038|12108|12|
Brand|BY|337|49960|11911|12|
Pahlen|SH|161|54267|9300|12|
Völkershausen|TH|360|50800|10050|12|
Hüttenrode|ST|125|51769|10904|12|
Mogendorf|RP|369|50494|7760|12|
Oberreichenbach|BY|85|49590|10769|12|
Prötzel|BB|218|52637|13988|12|
Schlehdorf|BY|19|47658|11315|12|
Goel|SH|165|54284|10940|12|n
Mastershausen|RP|282|50067|7350|12|
Schülp bei Rendsburg|SH|168|54259|9630|12|
Thundorf in Unterfranken|BY|17|50201|10319|12|
Crostwitz|SN|23|51238|14243|12|
Reinhardshausen|HE|357|51112|9075|12|n
Rübeland|ST|125|51756|10847|12|
Ersingen|BW|2|48293|9855|12|n
Glan-Münchweiler|RP|175|49472|7442|12|
Manschnow|BB|218|52550|14553|12|n
Niederlangen|NI|79|52857|7282|12|
Großeibstadt|BY|290|50301|10410|11|
Kriebitzsch|TH|3|51024|12333|11|
Sembach|RP|148|49512|7867|11|
Friedewald|RP|4|50711|7960|11|
Heuchelheim bei Frankenthal|RP|286|49563|8291|11|
Lautrach|BY|348|47898|10118|11|
Malgersdorf|BY|296|48533|12750|11|
Fellheim|BY|348|48073|10152|11|
Sörgenloch|RP|204|49883|8201|11|
Tüttendorf|SH|168|54400|10000|11|
Polle|NI|142|51899|9404|11|
Baudenbach|BY|232|49625|10536|11|
Berg im Gau|BY|228|48633|11250|11|
Talheim|BW|341|48017|8667|11|
Domsühl|MV|193|53487|11771|11|
Jävenitz|ST|5|52524|11499|11|
Lüderitz|ST|326|52509|11743|11|
Mehringen|ST|305|51727|11513|11|
Mehlbach|RP|148|49517|7717|11|
Dierkow-West|MV|293|54106|12150|11|t
Domersleben|ST|44|52092|11438|11|
Hohenbocka|BB|247|51431|14010|11|
Kayhude|SH|170|53756|10132|11|
Holler|RP|369|50417|7833|11|
Stößen|ST|42|51114|11924|11|
Sölden|BW|39|47933|7817|11|
Abbesbüttel|NI|108|52352|10556|11|n
Markt Einersheim|BY|156|49687|10292|11|
Flacht|RP|284|50345|8050|11|
Bad Alexandersbad|BY|378|50017|12017|11|
Bokholt-Hanredder|SH|166|53788|9736|11|
Krickenbach|RP|148|49367|7667|11|
Landolfshausen|NI|116|51533|10100|11|
Doberschau-Gaußig|SN|23|51152|14396|11|
Giersleben|ST|305|51767|11567|11|
Gusenburg|RP|340|49633|6900|11|
Ober-Flörsheim|RP|7|49683|8155|11|
Olsbrücken|RP|148|49539|7659|11|
Retgendorf|MV|193|53729|11504|11|
Lieser|RP|28|49917|7017|11|
Steinkirchen|BY|82|48383|12083|11|
Tuchenbach|BY|102|49528|10860|11|
Lichtenberg|BY|140|50383|11676|11|
Nordleda|NI|54|53767|8833|11|
Biebelried|BY|156|49767|10083|11|
Nauroth|RP|4|50699|7875|11|
Obermoschel|RP|66|49728|7773|11|
Axstedt|NI|260|53355|8775|11|
Linau|SH|163|53644|10468|11|
Longkamp|RP|28|49890|7118|11|
Markt Nordheim|BY|232|49591|10356|11|
Speinshart|BY|233|49790|11820|11|
Ströbeck|ST|125|51914|10944|11|
Hürup|SH|169|54750|9533|11|
Wolkramshausen|TH|237|51422|10738|11|
Alt Meteln|MV|239|53747|11341|11|
Bleialf|RP|75|50233|6283|11|
Günthersdorf|ST|300|51346|12172|11|
Kavelstorf|MV|292|54006|12191|11|
Neverin|MV|209|53621|13337|11|
Röfingen|BY|117|48424|10443|11|
Zenting|BY|98|48791|13260|11|
Lindenberg|RP|16|49380|8099|11|
Reichenbach|BY|47|49183|12350|11|
Trassem|RP|340|49578|6525|11|
Wiednitz|SN|23|51386|14027|11|
Klein Berßen|NI|79|52768|7462|11|
Kirchbrak|NI|142|51966|9575|11|
Muschwitz|ST|42|51193|12121|11|
Raitenbuch|BY|365|49015|11125|11|
Üdersdorf|RP|356|50150|6800|11|
Görsbach|TH|237|51462|10937|11|
Töpen|BY|140|50391|11873|11|
Brehme|TH|73|51494|10359|11|
Helferskirchen|RP|369|50510|7812|11|
Wassenach|RP|0|50433|7283|11|
Brauneberg|RP|28|49906|6981|11|
Edersleben|ST|206|51417|11283|11|
Staudach-Egerndach|BY|338|47783|12483|11|
Aichen|BY|117|48229|10540|11|
Diebach|BY|12|49309|10192|11|
Engeln|NI|62|52794|8918|11|
Holzgünz|BY|348|48025|10259|11|
Lonnig|RP|208|50310|7405|11|
Ergersheim|BY|232|49517|10333|11|
Kirschweiler|RP|31|49750|7250|11|
Schneidlingen|ST|305|51894|11445|11|
Uhyst|SN|115|51365|14506|11|
Alfeld|BY|242|49433|11550|11|
Altkirchen|TH|3|50933|12350|11|
Mühl Rosin|MV|292|53764|12214|11|
Egg an der Günz|BY|348|48087|10285|11|
Ellzee|BY|117|48340|10319|11|
Geisleden|TH|73|51350|10200|11|
Nützen|SH|170|53867|9917|11|
Zwochau|SN|238|51465|12268|11|
Frauenprießnitz|TH|298|51017|11733|11|
Pölitz|SH|172|53773|10383|11|
Gnutz|SH|168|54133|9817|11|
Irlbach|BY|328|48841|12751|11|
Oberfell|RP|208|50260|7445|11|
Riegsee|BY|103|47699|11234|11|
Wilgartswiesen|RP|335|49209|7874|11|
Eichenbarleben|ST|44|52167|11401|11|
Groß Wokern|MV|292|53751|12492|11|
Eimen|NI|142|51883|9783|11|
Groß Munzel|NI|306|52366|9478|11|n
Lasbek|SH|172|53733|10367|11|
Molschleben|TH|110|51000|10783|11|
Neukirchen-Balbini|BY|310|49291|12436|11|
Uelversheim|RP|204|49810|8289|11|
Ebersbach|SN|217|51099|13114|11|
Sievershütten|SH|170|53842|10112|11|
Weisel|RP|284|50117|7800|11|
Klink|MV|209|53478|12621|11|
Schneckenlohe|BY|173|50212|11194|11|
Mellenbach-Glasbach|TH|301|50617|11100|11|
Sudwalde|NI|62|52793|8836|11|
Wiederstedt|ST|206|51665|11527|11|
Maxsain|RP|369|50543|7785|11|
Maßweiler|RP|335|49267|7533|11|
Großkarlbach|RP|16|49538|8225|11|
Hassendorf|NI|294|53109|9265|11|
Poseritz|MV|355|54298|13275|11|
Dommershausen|RP|282|50150|7400|11|
Lehe|SH|161|54341|9024|11|
Rathmannsdorf|SN|332|50930|14142|11|
Ruppach-Goldhausen|RP|369|50467|7883|11|
Mechterstädt|TH|110|50942|10524|11|
Ebersdorf|NI|294|53525|9049|11|
Witterda|TH|333|51036|10890|11|
Pellworm|SH|164|54516|8645|11|
Wehr|RP|0|50417|7217|11|
Aach|RP|340|49783|6600|11|
Udenhausen|HE|150|51464|9463|11|n
Wagenhoff|NI|108|52552|10523|11|
Altengottern|TH|347|51164|10581|11|
Goseck|ST|42|51200|11867|11|
Kührstedt|NI|54|53578|8801|11|
Kallstadt|RP|16|49491|8176|11|
Neunkhausen|RP|369|50707|7903|11|
Prebitz|BY|24|49833|11683|11|
Dankmarshausen|TH|360|50925|10016|11|
Genderkingen|BY|65|48700|10883|11|
Michelau im Steigerwald|BY|312|49906|10431|11|
Ederheim|BY|65|48808|10466|11|
Emtmannsberg|BY|24|49892|11645|11|
Trittenheim|RP|340|49825|6899|11|
Altenkrempe|SH|165|54133|10833|11|
Heistenbach|RP|284|50379|7986|11|
Kastorf|SH|163|53746|10567|11|
Nindorf|SH|161|54083|9117|11|
Nörtershausen|RP|208|50217|7483|11|
Wetterzeube|ST|42|51000|12017|11|
Felm|SH|168|54417|10050|11|
Insingen|BY|12|49300|10167|11|
Schmiechen|BY|1|48217|10967|11|
Born a. Darß|MV|355|54385|12530|11|
Büchel|RP|51|50173|7083|11|
Faid|RP|51|50144|7120|11|
Groß Ippener|NI|252|52967|8617|11|
Oberpöring|BY|59|48702|12825|11|
Burgschwalbach|RP|284|50283|8083|11|
Neuberend|SH|169|54550|9533|11|
Stockheim|BY|290|50460|10273|11|
Betzendorf|NI|197|53138|10313|11|
Lauter|BY|21|49973|10788|11|
Schlagsdorf|MV|239|53734|10826|11|
Aletshausen|BY|117|48199|10389|11|
Meerdorf|NI|264|52346|10317|11|n
Neukirchen|SH|167|54215|10554|11|n
Kehrig|RP|208|50283|7217|11|
Krumpa|ST|300|51297|11844|11|
Wendtorf|SH|167|54412|10290|11|
Wiesen|BY|13|50117|9367|11|
Altenkirchen|MV|355|54636|13343|11|
Luhden|NI|306|52225|9093|11|
Mariental|NI|132|52276|10984|11|
Bundenthal|RP|335|49096|7808|11|
Rethen|NI|108|52377|10479|11|n
Schleid|TH|360|50700|9967|11|
Dippach|TH|360|50920|10042|11|
Badem|RP|75|50000|6617|11|
Glött|BY|63|48500|10483|11|
Hörden|NI|116|51668|10284|11|
Krebeck|NI|116|51583|10117|11|
Langula|TH|347|51150|10417|11|
Wildemann|NI|109|51828|10282|11|
Todenbüttel|SH|168|54133|9550|11|
Schönburg|ST|42|51167|11867|11|
Dersekow|MV|354|54046|13292|11|
Gilten|NI|128|52700|9583|11|
Messingen|NI|79|52467|7467|11|
Theuma|SN|353|50470|12222|11|
Frauenwald|TH|144|50584|10858|11|
Raben Steinfeld|MV|193|53601|11505|11|
Leitzkau|ST|147|52058|11952|11|
Lissendorf|RP|356|50317|6600|11|
Mittelhof|RP|4|50775|7805|11|
Giekau|SH|167|54317|10517|11|
Gramkow|MV|239|53921|11317|11|
Kupferberg|BY|174|50140|11578|11|
Kölbingen|RP|369|50550|7933|11|
Riol|RP|340|49793|6792|11|
Schwarzenbach|BY|337|49839|12380|11|n
Bastorf|MV|292|54126|11697|11|
Buchholz|SH|161|53988|9224|11|
Hellingen|TH|136|50250|10683|11|
Kröppelshagen-Fahrendorf|SH|163|53490|10317|11|
Waxweiler|RP|75|50093|6363|11|
Dohren|NI|79|52650|7583|11|
Zarrendorf|MV|355|54237|13101|11|
Groß Santersleben|ST|44|52191|11455|11|
Reil|RP|28|50017|7117|11|
Wipfeld|BY|312|49917|10167|11|
Haselau|SH|166|53662|9620|11|
Ippesheim|BY|232|49602|10226|11|
Lochau|ST|300|51397|12053|11|n
Timmaspe|SH|168|54140|9894|11|
Wallwitz|ST|300|51580|11929|11|
Wester-Ohrstedt|SH|164|54508|9186|11|
Kusey|ST|5|52580|11091|11|
Reichenwalde|BB|249|52267|14000|11|
Reinberg|MV|209|53675|13144|11|n
Stadtrandsiedlung Malchow|BE|27|52583|13478|11|t
Geitelde|NI|304|52210|10469|11|n
Uftrungen|ST|206|51499|10981|11|
Hammoor|SH|172|53714|10322|11|
Agathenburg|NI|323|53561|9532|11|
Walkertshofen|BY|14|48226|10588|11|
Wernersberg|RP|334|49191|7928|11|
Kinderbeuern|RP|28|50009|7024|11|
Mettendorf|RP|75|49948|6330|11|
Nauwalde|SN|210|51418|13410|11|
Schwedelbach|RP|148|49496|7594|11|
Dahme|SH|165|54217|11083|11|
Erdeborn|ST|206|51476|11635|11|
Irchenrieth|BY|233|49623|12225|11|
Altenfeld|TH|144|50565|10962|11|
Börnichen/Erzgebirge|SN|86|50750|13141|11|
Ebenweiler|BW|272|47900|9517|11|
Habach|BY|362|47733|11283|11|
Kühndorf|TH|307|50609|10489|11|
Langeln|ST|125|51912|10794|11|
Timmenrode|ST|125|51771|11006|11|
Wardow|MV|292|53930|12408|11|
Hasel|BW|194|47653|7897|11|
Schlegel|SN|115|50978|14877|11|
Stedten|ST|206|51443|11693|11|
Deuna|TH|73|51354|10474|11|
Neuenkirchen|NI|62|52776|8750|11|
Meitzendorf|ST|44|52213|11562|11|n
Windhausen|NI|116|51785|10212|11|
Wolferstadt|BY|65|48904|10781|11|
Dunum|NI|374|53600|7650|11|
Klieken|ST|373|51888|12371|11|
Kriegsfeld|RP|66|49710|7917|11|
Neustadt am Rennsteig|TH|144|50582|10933|11|
Riethnordhausen|TH|333|51083|11000|11|
Binsfeld|RP|28|49967|6717|11|
Balje|NI|323|53833|9133|11|
Brockum|NI|62|52467|8417|11|
Breitbrunn|BY|127|50017|10700|11|
Frankenstein|RP|148|49440|7977|11|
Sommersdorf|ST|44|52167|11083|11|
Wolsdorf|NI|132|52191|10939|11|
Auhausen|BY|65|49008|10622|11|
Antdorf|BY|362|47751|11308|11|
Holzappel|RP|284|50350|7900|11|
Trebendorf|SN|115|51533|14567|11|
Mainzweiler|SL|231|49417|7118|11|n
Hohenfelde|SH|167|54367|10500|11|
Werpeloh|NI|79|52872|7508|11|
Clingen|TH|176|51232|10933|11|
Großnaundorf|SN|23|51200|13933|11|
Heringsdorf|SH|165|54301|11007|11|
Herrngiersdorf|BY|153|48789|12072|11|
Weisen|BB|270|53025|11787|11|
Windeby|SH|168|54460|9785|11|
Bergen|SN|353|50471|12274|11|
Seinsheim|BY|156|49641|10220|11|
Dormettingen|BW|381|48237|8773|11|
Lürschau|SH|169|54550|9500|11|
Ockenfels|RP|235|50576|7275|11|
Rhade|NI|294|53329|9114|11|
Barwedel|NI|108|52522|10775|10|
Klüsserath|RP|340|49845|6851|10|
Straupitz|BB|56|51914|14123|10|
Mönchhagen|MV|292|54152|12217|10|
Raßnitz|ST|300|51391|12094|10|n
Tolk|SH|169|54580|9638|10|
Bechtsrieth|BY|233|49645|12210|10|
Groß Laasch|MV|193|53346|11549|10|
Löberitz|ST|11|51654|12146|10|
Neuharlingersiel|NI|374|53700|7703|10|
Wirdum|NI|15|53477|7206|10|
Alt Wallmoden|NI|304|52019|10303|10|n
Essel|NI|128|52691|9641|10|
Jameln|NI|196|53050|11083|10|
Spergau|ST|300|51294|12023|10|
Hiddensee|MV|355|54567|13104|10|n
Rickert|SH|168|54333|9667|10|
Betheln|NI|137|52114|9794|10|
Bornich|RP|284|50127|7766|10|
Engelthal|BY|242|49472|11399|10|
Sandau (Elbe)|ST|326|52790|12046|10|
Wolken|RP|208|50333|7467|10|
Großkayna|ST|300|51291|11933|10|
Milz|TH|136|50378|10538|10|
Niederfell|RP|208|50283|7467|10|
Peißen|ST|300|51503|12057|10|
Suddendorf|NI|111|52301|7226|10|
Mellinghausen|NI|62|52707|8897|10|
Riedenberg|BY|17|50320|9861|10|
Achslach|BY|274|48972|12935|10|
Auleben|TH|237|51426|10930|10|
Borrentin|MV|209|53810|12967|10|
Groß Rodensleben|ST|44|52121|11384|10|
Heyersum|NI|137|52157|9813|10|n
Körperich|RP|75|49924|6260|10|
Neufraunhofen|BY|181|48400|12217|10|
Roden|BY|200|49896|9626|10|
Beutelsbach|BY|263|48550|13117|10|
Polleben|ST|206|51580|11599|10|
Rhodt unter Rietburg|RP|334|49270|8108|10|
Rothenfels|BY|200|49891|9593|10|
Hülsede|NI|306|52250|9362|10|
Osterhausen|ST|206|51454|11505|10|
Wendorf|MV|355|54255|13077|10|
Derschen|RP|4|50717|7983|10|
Jühnde|NI|116|51467|9800|10|
Weddersleben|ST|125|51765|11085|10|
Scharfenstein|SN|86|50704|13056|10|
Friedrichsbrunn|ST|125|51690|11037|10|
Hellwege|NI|294|53074|9236|10|
Mühlen Eichsen|MV|239|53758|11250|10|
Reuth|SN|353|50617|12217|10|n
Tagmersheim|BY|65|48817|10967|10|
Vorwerk|NI|294|53183|9150|10|
Brokdorf|SH|171|53864|9323|10|
Dieterskirchen|BY|310|49417|12417|10|
Glöthe|ST|305|51910|11675|10|
Ummendorf|ST|44|52156|11182|10|
Bufleben|TH|110|51000|10733|10|
Nostorf|MV|193|53407|10654|10|
Rambin|MV|355|54356|13204|10|
Wangerooge|NI|99|53790|7899|10|
Barver|NI|62|52621|8592|10|
Grolsheim|RP|204|49908|7916|10|
Rohrsen|NI|236|52711|9231|10|
Weißenohe|BY|91|49631|11254|10|
Ediger-Eller|RP|51|50117|7150|10|
Haina|TH|110|50990|10518|10|
Neulewin|BB|218|52724|14279|10|
Lüdersfeld|NI|306|52360|9254|10|
Münster|BY|14|48229|10636|10|n
Harsdorf|BY|174|50033|11567|10|
Soltendieck|NI|344|52874|10762|10|
Asselfingen|BW|2|48530|10192|10|
Dannewerk|SH|169|54483|9500|10|
Markt Taschendorf|BY|232|49701|10556|10|
Kellenhusen|SH|165|54193|11062|10|
Zöschen|ST|300|51358|12116|10|
Erkerode|NI|375|52205|10710|10|
Garlstorf|NI|124|53237|10101|10|
Laubach|RP|51|50233|7073|10|
Munkbrarup|SH|169|54800|9567|10|
Warnow|MV|292|53786|11881|10|
Oberelbert|RP|369|50392|7817|10|
Sankt Margarethen|SH|171|53892|9253|10|
Frankenthal|SN|23|51131|14109|10|
Niederzimmern|TH|364|51005|11190|10|
Rugendorf|BY|174|50200|11467|10|
Brahmenau|TH|112|50924|12159|10|
Huede|NI|62|52496|8358|10|n
Grabsleben|TH|110|50936|10835|10|
Martensrade|SH|167|54283|10400|10|
Melchow|BB|22|52776|13706|10|
Oberzissen|RP|0|50450|7200|10|
Ruhwinkel|SH|167|54100|10217|10|
Flammersfeld|RP|4|50647|7527|10|
Brekendorf|SH|168|54421|9634|10|
Gerolfingen|BY|12|49053|10512|10|
Haßleben|TH|333|51109|10996|10|
Dudeldorf|RP|75|49975|6637|10|
Horben|BW|39|47933|7867|10|
Ingersleben|TH|110|50922|10936|10|
Süplingen|ST|44|52288|11324|10|
Bärenstein|SN|332|50801|13798|10|
Groß Quenstedt|ST|125|51933|11117|10|
Trollenhagen|MV|209|53607|13291|10|
Aura im Sinngrund|BY|200|50178|9576|10|
Heuerßen|NI|306|52330|9277|10|
Regesbostel|NI|124|53383|9650|10|
Burgwerben|ST|42|51223|11984|10|
Martinsheim|BY|156|49624|10149|10|
Rohr|TH|307|50576|10497|10|
Struvenhütten|SH|170|53867|10050|10|
Todendorf|SH|172|53695|10348|10|
Wattmannshagen|MV|292|53776|12407|10|
Weste|NI|344|53059|10703|10|
Bergen|BY|365|49074|11114|10|
Buchbrunn|BY|156|49760|10137|10|
Oberseifersdorf|SN|115|50943|14804|10|n
Wiedensahl|NI|306|52384|9120|10|
Dachsenhausen|RP|284|50254|7727|10|
Herzhorn|SH|171|53783|9483|10|
Sulzheim|RP|7|49843|8092|10|
Windberg|BY|328|48943|12746|10|
Briedel|RP|51|50017|7150|10|
Fürsteneck|BY|98|48717|13467|10|
Mittelneufnach|BY|14|48176|10598|10|
Stadum|SH|164|54733|9050|10|
Voigtstedt|TH|176|51392|11309|10|
Müschenbach|RP|369|50683|7783|10|
Apfeldorf|BY|180|47900|10933|10|
Groß Rheide|SH|169|54442|9435|10|
Mammelzen|RP|4|50700|7667|10|
Niederdürenbach|RP|0|50450|7183|10|
Siebeldingen|RP|334|49209|8051|10|
Siggelkow|MV|193|53387|11938|10|
Ungerhausen|BY|348|48006|10267|10|
Volxheim|RP|18|49817|7933|10|
Bötersen|NI|294|53133|9317|10|
Grebin|SH|167|54200|10500|10|
Kyllburg|RP|75|50039|6595|10|
Riepsdorf|SH|165|54226|10972|10|
Winden|RP|106|49098|8117|10|
Süderstapel|SH|169|54350|9219|10|
Trechtingshausen|RP|204|50010|7847|10|
Uenglingen|ST|326|52618|11809|10|
Bonefeld|RP|235|50524|7489|10|
Langenbach bei Marienberg|RP|369|50638|7948|10|n
Vorbach|BY|233|49821|11736|10|
Biendorf|MV|292|54075|11701|10|
Binnen|NI|236|52617|9133|10|
Leonberg|BY|337|49947|12285|10|
Oberpleichfeld|BY|380|49877|10087|10|
Sitzendorf|TH|301|50632|11172|10|
Drentwede|NI|62|52744|8565|10|
Freienbessingen|TH|176|51233|10767|10|
Hopferau|BY|259|47617|10633|10|
Wohnbach|HE|370|50429|8829|10|n
Breitenburg|SH|171|53906|9570|10|
Imsbach|RP|66|49583|7883|10|
Mühlhausen im Täle|BW|114|48577|9657|10|
Nudersdorf|ST|373|51930|12596|10|
Obermehler|TH|347|51270|10598|10|
Puschwitz|SN|23|51255|14301|10|
Reußen|ST|300|51501|12130|10|
Bolsterlang|BY|243|47467|10233|10|
Dägeling|SH|171|53883|9533|10|
Flessau|ST|326|52760|11671|10|
Obersinn|BY|200|50209|9615|10|
Seehof|MV|239|53692|11433|10|
Heretsried|BY|14|48460|10736|10|
Pelm|RP|356|50232|6691|10|
Breddin|BB|261|52886|12224|10|
Brumby|ST|305|51896|11718|10|
Grabowhöfe|MV|209|53569|12595|10|
Grafhorst|NI|132|52445|10945|10|
Hepstedt|NI|294|53259|9082|10|
Rechtenbach|BY|200|49983|9508|10|
Weinsheim|RP|75|50233|6467|10|
Flomborn|RP|7|49691|8149|10|
Thanstein|BY|310|49383|12467|10|
Täferrot|BW|258|48850|9838|10|
Dettighofen|BW|358|47623|8485|10|
Dreikirchen|RP|369|50433|7950|10|
Ernstroda|TH|110|50865|10621|10|
Gries|RP|175|49417|7400|10|
Stammham|BY|6|48250|12883|10|
Veltheim|NI|375|52219|10683|10|
Kaltenwestheim|TH|307|50610|10117|10|
Kirchwald|RP|208|50367|7150|10|
Kleinwenden|TH|237|51416|10659|10|n
Mesekenhagen|MV|354|54148|13318|10|
Retschow|MV|292|54046|11878|10|
Ringleben|TH|176|51367|11217|10|
Sehlde|NI|375|52039|10266|10|
Seyda|ST|373|51882|12908|10|n
Golmbach|NI|142|51900|9550|10|
Neudorf-Bornstein|SH|168|54433|9950|10|
Breitenbach|TH|307|50689|10492|10|n
Breitscheidt|RP|4|50750|7650|10|
Gückingen|RP|284|50391|8007|10|
Halbemond|NI|15|53567|7290|10|
Uehrde|NI|375|52099|10765|10|
Freisbach|RP|106|49272|8272|10|
Jerrishoe|SH|169|54657|9369|10|
Plötzky|ST|305|52052|11802|10|
Prittitz|ST|42|51150|11930|10|
Todesfelde|SH|170|53900|10183|10|
Frei-Laubersheim|RP|18|49800|7900|10|
Emmelsbüll-Horsbüll|SH|164|54817|8700|10|
Bockhorst|NI|79|53033|7576|10|
Großmonra|TH|333|51213|11296|10|
Langstedt|SH|169|54617|9383|10|
Loddin|MV|354|54022|14008|10|
Masburg|RP|51|50241|7117|10|
Mohrkirch|SH|169|54667|9717|10|
Trappstadt|BY|290|50319|10570|10|
Windelsbach|BY|12|49400|10300|10|
Hauptbahnhof|NI|38|52250|10550|10|t
Sindelsdorf|BY|362|47725|11333|10|
Thomm|RP|340|49741|6805|10|
Dollerup|SH|169|54778|9680|10|
Mixdorf|BB|249|52200|14400|10|
Hermsdorf|SN|332|50923|13735|10|n
Großlittgen|RP|28|50028|6799|10|
Pottum|RP|369|50600|8000|10|
Quellendorf|ST|11|51749|12128|10|
Treffelstein|BY|47|49422|12616|10|
Woltersdorf|NI|196|52950|11217|10|
Beuna|ST|300|51317|11950|10|
Negernbötel|SH|170|53983|10250|10|
Bentzin|MV|354|53946|13273|10|
Steinberg|SH|169|54767|9783|10|
Tyrlaching|BY|6|48067|12667|10|
Bubsheim|BW|341|48117|8833|10|
Roggendorf|MV|239|53693|11014|10|
Kindenheim|RP|16|49611|8164|10|
Lauchröden|TH|360|50994|10157|10|
Dreisen|RP|66|49603|8011|10|
Pellingen|RP|340|49676|6671|10|
Wahlitz|ST|147|52104|11780|10|
Grafengehaig|BY|174|50203|11594|10|
Knittelsheim|RP|106|49192|8251|10|
Niedererbach|RP|369|50426|7974|10|
Bovenau|SH|168|54333|9833|10|
Carpin|MV|209|53357|13243|10|
Frankenwinheim|BY|312|49887|10314|10|
Nöbdenitz|TH|3|50867|12283|10|
Sondheim vor der Rhön|BY|290|50465|10157|10|
Weddelbrook|SH|170|53900|9833|10|
Berkenbrück|BB|249|52350|14150|10|
Heinade|NI|142|51833|9633|10|
Kaub|RP|284|50088|7761|10|
Marienrachdorf|RP|369|50550|7717|10|
Eimke|NI|344|52966|10313|10|
Sehlem|NI|137|52012|9976|10|
Altenpleen|MV|355|54355|12956|10|
Ehingen|BY|14|48600|10800|10|
Herschdorf|TH|299|50712|11537|10|n
Langenfeld|BY|232|49617|10517|10|
Obernfeld|NI|116|51550|10233|10|
Tating|SH|164|54326|8708|10|
Echem|NI|197|53333|10533|10|
Großbartloff|TH|73|51250|10217|10|
Hollingstedt|SH|169|54459|9337|10|
Kannawurf|TH|333|51267|11133|10|
Kapsweyer|RP|334|49044|8022|10|
Preetz|MV|355|54350|12989|10|
Trausnitz|BY|310|49521|12262|10|
Wald|BY|348|47972|10300|10|n
Zangberg|BY|221|48275|12423|10|
Adenstedt|NI|137|51998|9935|10|
Gerach|BY|21|50033|10800|10|
Uthlede|NI|54|53311|8579|10|
Alt Tucheband|BB|218|52537|14512|10|
Brügge|SH|168|54176|10069|10|
Greimerath|RP|340|49562|6684|10|
Oldendorf (Luhe)|NI|197|53156|10214|10|
Höheischweiler|RP|335|49233|7550|10|
Nister|RP|369|50676|7838|10|
Ramberg|RP|334|49260|8008|10|
Bark|SH|170|53912|10180|10|
Nusse|SH|163|53656|10584|10|
Nessa|ST|42|51146|12009|10|
Glowe|MV|355|54569|13466|10|
Hendungen|BY|290|50395|10352|10|
Podelzig|BB|218|52472|14535|10|
Arenshausen|TH|73|51376|9969|10|
Bettingen|RP|75|49942|6402|10|
Rehe|RP|369|50633|8117|10|
Schönberg|SN|383|50868|12491|10|
Urbach|TH|347|51295|10605|10|n
Weißig|SN|210|51292|13441|10|n
Balzfeld|BW|285|49269|8789|10|n
Bundenbach|RP|31|49843|7378|10|
Büttstedt|TH|73|51260|10306|10|
Görmin|MV|354|53991|13270|10|
Niedermerz|NW|70|50882|6266|10|n
Nordheim am Main|BY|156|49859|10185|10|
Spiesheim|RP|7|49810|8127|10|
Dernbach|RP|235|50550|7600|10|
Sülstorf|MV|193|53509|11375|10|
Ziertheim|BY|63|48652|10399|10|
Herforst|RP|75|49950|6700|10|
Teuchel|ST|373|51888|12646|10|n
Großholbach|RP|369|50450|7883|10|
Scherstetten|BY|14|48180|10640|10|
Brüggen|NI|137|52042|9774|10|
Dalheim|RP|204|49827|8295|10|
Groß Wittensee|SH|168|54400|9767|10|
Grube|SH|165|54233|11033|10|
Kirchtimke|NI|294|53250|9150|10|
Medlingen|BY|63|48570|10316|10|
Schlaitz|ST|11|51659|12428|10|
Großbardorf|BY|290|50267|10367|10|
Ramsin|ST|11|51611|12238|10|n
Beedenbostel|NI|46|52643|10259|10|
Wallendorf|ST|300|51360|12075|10|
Belleben|ST|305|51675|11634|10|
Bennungen|ST|206|51461|11118|10|
Ellgau|BY|14|48600|10867|10|
Hanstedt Eins|NI|344|53046|10374|10|n
Alesheim|BY|365|49046|10865|10|
Großwoltersdorf|BB|246|53067|13100|10|
Hedersleben|ST|206|51549|11650|10|
Niederdreisbach|RP|4|50750|7924|10|
Dörrenbach|RP|334|49090|7961|10|
Essing|BY|153|48935|11790|10|
Heinsen|NI|137|52063|9663|10|n
Sehlen|MV|355|54380|13389|10|
Falkenfels|BY|328|49004|12595|10|
Gutenberg|RP|18|49883|7800|10|
Pfeffelbach|RP|175|49540|7328|10|
Aarbergen|HE|288|50250|8067||
Aasbüttel|SH|171|54067|9433||
Abbenrode|ST|125|51929|10626||
Abberode|ST|206|51615|11290||
Abentheuer|RP|31|49650|7100||
Abtlöbnitz|ST|42|51080|11719||
Abtsbessingen|TH|176|51261|10763||
Abtsteinach|HE|26|49537|8788||
Abtswind|BY|156|49770|10373||
Abtweiler|RP|18|49750|7650||
Achberg|BW|272|47633|9717||
Achim|NI|375|52059|10611||
Acht|RP|208|50367|7067||
Achtelsbach|RP|31|49625|7090||
Achterwehr|SH|168|54313|9966||
Ackendorf|ST|44|52224|11440||
Adamshoffnung|MV|209|53447|12363||
Adelschlag|BY|74|48840|11219||
Adelsdorf|BY|85|49712|10895||
Adelshofen|BY|12|49433|10167||
Adenbach|RP|175|49667|7650||
Aderstedt|ST|125|52031|10997||
Aderstedt|ST|305|51780|11696||
Aebtissinwisch|SH|171|53967|9283||
Affinghausen|NI|62|52783|8883||
Affler|RP|75|50017|6150||
Agethorst|SH|171|54020|9436||
Aham|BY|181|48526|12461||
Ahlefeld|SH|168|54404|9679||
Ahlstädt|TH|136|50533|10683||
Ahlum|ST|5|52694|11010||
Ahnatal|HE|150|51350|9383||
Ahneby|SH|169|54717|9733||
Ahorn|BW|201|49508|9527||
Ahorntal|BY|24|49850|11433||
Ahrensfelde|BB|22|52577|13580||
Ahrenshagen-Daskow|MV|355|54250|12567||
Ahrenshoop|MV|355|54383|12433||
Ahrenshöft|SH|164|54550|9067||
Ahrenviöl|SH|164|54531|9207||
Ahrenviölfeld|SH|164|54534|9275||
Aicha vorm Wald|BY|263|48676|13295||
Aichtal|BW|88|48633|9267||
Aichwald|BW|88|48750|9387||
Ailertchen|RP|369|50599|7942||
Aiterhofen|BY|328|48845|12624||
Aitern|BW|194|47800|7900||
Albersdorf|TH|298|50903|11773||
Albersroda|ST|300|51284|11715||
Alberstedt|ST|300|51448|11625||
Albessen|RP|175|49517|7333||
Albsfelde|SH|163|53683|10700||
Alf|RP|51|50054|7123||
Alflen|RP|51|50177|7040||
Alfstedt|NI|294|53550|9067||
Algenstedt|ST|5|52598|11442||
Alikendorf|ST|44|51988|11284||
Alken|RP|208|50250|7450||
Alkersleben|TH|144|50850|11033||
Alkersum|SH|164|54708|8509||
Allenbach|RP|31|49754|7167||
Allendorf|RP|284|50268|7999||
Allendorf|TH|301|50655|11158||
Allendorf (Eder)|HE|357|51033|8679||
Allendorf (Eder) Battenfeld|HE|357|51033|8667||
Allendorf (Eder) Haine|HE|357|51033|8717||
Allendorf (Eder) Osterfeld|HE|357|51050|8650||
Allendorf (Eder) Rennertehausen|HE|357|51017|8683||
Allendorf (Lumda)|HE|107|50683|8833||
Allenfeld|RP|18|49867|7667||
Alleringersleben|ST|44|52214|11142||
Alleshausen|BW|29|48104|9622||
Allmannshofen|BY|14|48613|10809||
Allmannsweiler|BW|29|48028|9594||
Allrode|ST|125|51679|10968||
Almdorf|SH|164|54583|9017||
Almersbach|RP|4|50683|7633||
Almstedt|NI|137|52032|9962||
Alperstedt|TH|333|51092|11045||
Alsbach|RP|369|50464|7662||
Alsdorf|RP|75|49888|6468||
Alsenbrück-Langmeil|RP|66|49566|7885||
Alt Bennebek|SH|169|54383|9433||
Alt Bukow|MV|292|53998|11607||
Alt Krenzlin|MV|193|53318|11308||
Alt Krüssow|BB|270|53150|12267||
Alt Kätwin|MV|292|53960|12318||
Alt Mölln|SH|163|53623|10662||
Alt Rehse|MV|209|53498|13163||
Alt Ruppin|BB|261|52948|12848||
Alt Schwerin|MV|209|53513|12346||
Alt Schönau|MV|209|53585|12734||
Alt Sührkow|MV|292|53802|12651||
Alt Tellin|MV|354|53845|13244||
Alt Tucheband Alt Tucheband|BB|218|52539|14513||
Alt Tucheband Hathenow|BB|218|52504|14536||
Alt Tucheband Ratstock|BB|218|52522|14541||
Alt Zachun|MV|193|53494|11338||
Alt Zauche|BB|56|51917|14015||
Alt-Schadow|BB|56|52133|13950||
Altbrandsleben|ST|44|52074|11250||
Altdorf|BY|181|48556|12110||
Altdorf|RP|334|49287|8216||
Altenbamberg|RP|18|49783|7833||
Altenberga|TH|298|50833|11533||
Altenbeuthen|TH|301|50592|11601||
Altenbrak|ST|125|51726|10942||
Altendorf|BY|21|49800|11017||
Altendorf|BY|310|49406|12282||
Altenhagen|MV|209|53762|13105||
Altenhagen|MV|292|54027|11797||
Altenhausen|ST|44|52262|11254||
Altenhof|BB|22|52915|13713||
Altenhof|MV|209|53354|12357||
Altenhof|SH|168|54433|9867||
Altenmarkt an der Alz|BY|338|48003|12537||
Altenmoor|SH|171|53767|9567||
Altenroda|ST|42|51240|11565||
Altensalzwedel|ST|5|52770|11178||
Altenstadt an der Waldnaab|BY|233|49716|12160||
Altenzaun|ST|326|52740|12025||
Alterkülz|RP|282|50033|7467||
Alterode|ST|206|51676|11384||
Altersbach|TH|307|50700|10533||
Altertheim|BY|380|49717|9750||
Altglietzen|BB|218|52834|14090||
Altheim|BW|2|48328|9770||
Altheim|BW|29|48145|9447||
Altheim (Alb)|BW|2|48583|10033||
Althornbach|RP|335|49200|7367||
Althüttendorf|BB|22|52962|13807||
Altjeßnitz|ST|11|51692|12321||
Altkalen|MV|292|53899|12740||
Altlay|RP|51|49988|7272||
Altmannstein|BY|74|48899|11652||
Altmersleben|ST|5|52686|11424||
Altscheid|RP|75|50017|6400||
Altstrimmig|RP|51|50100|7300||
Altthymen|BB|246|53240|13163||
Altwarp|MV|354|53741|14265||
Altweidelbach|RP|282|49983|7567||
Altwigshagen|MV|354|53704|13836||
Am Großen Bruch|ST|44|52056|11072||
Am Großen Bruch Gunsleben|ST|44|52050|11033||
Am Großen Bruch Hamersleben|ST|44|52067|11083||
Am Großen Bruch Neuwegersleben|ST|44|52050|11100||
Amerdingen|BY|65|48726|10486||
Amesdorf|ST|305|51780|11600||
Ammeldingen an der Our|RP|75|49900|6250||
Ammeldingen bei Neuerburg|RP|75|50050|6283||
Ammerbuch|BW|342|48553|8972||
Ammersbek|SH|172|53700|10200||
Amorbach|BY|215|49644|9222||
Ampfurth|ST|44|52063|11314||
Amsdorf|ST|206|51465|11727||
Amtsberg|SN|86|50750|13006||
Andenhausen|TH|307|50667|10067||
Anderbeck|ST|125|51982|10934||
Anderlingen|NI|294|53374|9304||
Andervenne|NI|79|52500|7583||
Andisleben|TH|333|51083|10928||
Angelbachtal|BW|285|49233|8770||
Angelburg|HE|207|50806|8416||
Angelroda|TH|144|50750|10867||
Anger|BY|25|47802|12858||
Ankershagen|MV|209|53480|12967||
Annarode|ST|206|51550|11403||
Anning bei Sankt Georgen, Chiemgau|BY|338|47983|12567||
Anschau|RP|208|50300|7100||
Antrifttal|HE|352|50767|9183||
Antweiler|RP|0|50400|6833||
Apelern Apelern|NI|306|52290|9334||
Apelern Groß Hegesdorf|NI|306|52309|9306||
Apelern Kleinhegesdorf|NI|306|52318|9322||
Apelern Lyhren|NI|306|52301|9319||
Apelern Reinsdorf|NI|306|52290|9290||
Apelern Soldorf|NI|306|52308|9325||
Apfeltrach|BY|348|48017|10500||
Appeln|NI|54|53452|8896||
Appenweier|BW|255|48533|7983||
Arbach|RP|356|50283|7050||
Aremberg|RP|0|50417|6800||
Arendsee|ST|5|52867|11483||
Arenrath|RP|28|49950|6733||
Arensdorf|ST|11|51709|12013||
Arenzhain|BB|76|51674|13509||
Aresing|BY|228|48533|11300||
Arft|RP|208|50383|7083||
Argenbühl|BW|272|47667|9933||
Argenschwang|RP|18|49883|7700||
Arholzen|NI|142|51867|9567||
Arkebek|SH|161|54167|9250||
Arlewatt|SH|164|54533|9083||
Armstedt|SH|170|53971|9847||
Armstorf|NI|54|53600|9067||
Arnis|SH|169|54632|9924||
Arnsdorf|SN|23|51094|13992||
Arnsgereuth|TH|301|50609|11316||
Arnshöfen|RP|369|50541|7870||
Arnstedt|ST|206|51689|11499||
Arpsdorf|SH|168|54033|9867||
Asbach|RP|31|49817|7283||
Asbach-Sickenberg|TH|73|51283|10025||
Aschbach|RP|175|49600|7583||
Ascheffel|SH|168|54433|9700||
Aschenhausen|TH|307|50600|10200||
Aschersleben Aschersleben|ST|305|51752|11458||
Aschersleben Klein Schierstedt|ST|305|51750|11550||
Aschersleben Winningen|ST|305|51833|11450||
Aseleben|ST|206|51489|11673||
Aspach|TH|110|50953|10598||
Aspenstedt|ST|125|51936|10950||
Aspisheim|RP|204|49900|7983||
Ast, Gemeinde Frauenneuharting|BY|72|48016|12016||
Astert|RP|369|50695|7778||
Ateritz|ST|373|51739|12632||
Athenstedt|ST|125|51938|10912||
Attenhausen|RP|284|50292|7876||
Atterwasch|BB|321|51934|14626||
Atzelgift|RP|369|50700|7833||
Aubstadt|BY|290|50333|10433||
Auderath|RP|51|50183|7000||
Auel|RP|284|50167|7767||
Auen|RP|18|49833|7600||
Auengrund|TH|136|50467|10850||
Auenwald|BW|278|48933|9500||
Auerbach|SN|86|50683|12917||
Auerstedt|TH|364|51100|11589||
Auetal|NI|306|52239|9252||
Auetal Altenhagen|NI|306|52261|9057||
Auetal Antendorf|NI|306|52240|9293||
Auetal Bernsen|NI|306|52221|9170||
Auetal Borstel|NI|306|52229|9195||
Auetal Escher|NI|306|52237|9267||
Auetal Hattendorf|NI|306|52235|9282||
Auetal Kathrinhagen|NI|306|52236|9206||
Auetal Klein Holtensen|NI|306|52261|9287||
Auetal Poggenhagen|NI|306|52229|9206||
Auetal Raden|NI|306|52230|9310||
Auetal Rannenberg|NI|306|52217|9247||
Auetal Rehren A.O.|NI|306|52231|9236||
Auetal Rolfshagen|NI|306|52232|9144||
Auetal Schoholtensen|NI|306|52268|9286||
Auetal Westerwald|NI|306|52250|9237||
Auetal Wiersen|NI|306|52267|9307||
Augsdorf|ST|206|51601|11570||
Augustenkoog|SH|164|54382|8734||
Auhagen Auhagen|NI|306|52398|9297||
Auhagen Düdinghausen|NI|306|52414|9298||
Aull|RP|284|50386|8002||
Aulosen|ST|326|52993|11582||
Aumühle|SH|163|53533|10317||
Aura an der Saale|BY|17|50164|10007||
Aurach|BY|12|49250|10417||
Aurachtal|BY|85|49583|10833||
Aurich Brockzetel|NI|15|53482|7629||
Aurich Egels|NI|15|53467|7521||
Aurich Haxtum|NI|15|53459|7457||
Ausacker|SH|169|54733|9567||
Auufer|SH|171|53924|9683||
Auw an der Kyll|RP|75|49900|6617||
Auw bei Prüm|RP|356|50300|6333||
Aventoft|SH|164|54876|8769||
Averlak|SH|161|53940|9184||
Axien|ST|373|51702|12887||
Baabe|MV|355|54350|13700||
Baar|BY|1|48583|10967||
Baar|RP|356|50350|7050||
Baasdorf|ST|11|51708|11980||
Babben|BB|76|51713|13786||
Baben|ST|326|52697|11891||
Bach an der Donau|BY|275|49022|12304||
Bachenau|BW|131|49278|9194||
Bachenberg|RP|4|50717|7650||
Bachfeld|TH|319|50417|10983||
Bad Bayersoien|BY|103|47683|11000||
Bad Bederkesa|NI|54|53633|8850||
Bad Berleburg Alertshausen|NW|315|51058|8516||
Bad Berleburg Arfeld|NW|315|51018|8433||
Bad Berleburg Aue|NW|315|51056|8289||
Bad Berleburg Bad Berleburg|NW|315|51058|8396||
Bad Berleburg Beddelhausen|NW|315|51003|8488||
Bad Berleburg Berghausen|NW|315|51038|8355||
Bad Berleburg Diedenshausen|NW|315|51074|8503||
Bad Berleburg Dotzlar|NW|315|51016|8409||
Bad Berleburg Elsoff|NW|315|51026|8514||
Bad Berleburg Girkhausen|NW|315|51119|8456||
Bad Berleburg Hemschlar|NW|315|51015|8366||
Bad Berleburg Raumland|NW|315|51033|8386||
Bad Berleburg Richstein|NW|315|50988|8463||
Bad Berleburg Rinthe|NW|315|51008|8348||
Bad Berleburg Sassenhausen|NW|315|50994|8396||
Bad Berleburg Schwarzenau|NW|315|51027|8472||
Bad Berleburg Schüllar|NW|315|51084|8413||
Bad Berleburg Stünzel|NW|315|50985|8369||
Bad Berleburg Weidenhausen|NW|315|50995|8364||
Bad Berleburg Wemlighausen|NW|315|51077|8422||
Bad Berleburg Wingeshausen|NW|315|51071|8294||
Bad Berleburg Wunderthausen|NW|315|51097|8516||
Bad Bertrich|RP|51|50067|7033||
Bad Bodenteich|NI|344|52833|10683||
Bad Colberg-Heldburg|TH|136|50275|10767||
Bad Emstal|HE|150|51233|9250||
Bad Friedrichshall|BW|131|49234|9214||
Bad Gottleuba-Berggießhübel|SN|332|50858|13950||
Bad Grönenbach|BY|348|47877|10222||
Bad Harzburg Bad Harzburg|NI|109|51886|10560||
Bad Harzburg Bettingerode|NI|109|51903|10566||
Bad Harzburg Bündheim/Schlewecke|NI|109|51898|10547||
Bad Harzburg Bündheim/Schlewecke, Bündheim|NI|109|51893|10549||
Bad Harzburg Bündheim/Schlewecke, Schlewecke|NI|109|51900|10538||
Bad Harzburg Eckertal|NI|109|51900|10652||
Bad Harzburg Göttingerode|NI|109|51899|10518||
Bad Harzburg Harlingerode|NI|109|51912|10522||
Bad Harzburg Westerode|NI|109|51903|10567||
Bad Hindelang|BY|243|47506|10372||
Bad Krozingen|BW|39|47917|7700||
Bad Nenndorf Bad Nenndorf|NI|306|52338|9385||
Bad Nenndorf Horsten|NI|306|52339|9352||
Bad Nenndorf Riepen|NI|306|52345|9334||
Bad Nenndorf Waltringhausen|NI|306|52343|9405||
Bad Rodach|BY|50|50333|10783||
Bad Saarow Bad Saarow|BB|249|52283|14067||
Bad Saarow Neu Golm|BB|249|52300|14100||
Bad Saarow Petersdorf|BB|249|52317|14083||
Bad Saulgau|BW|316|48012|9504||
Bad Schussenried Dunzenhausen|BW|29|48019|9683||
Bad Schönborn|BW|149|49207|8644||
Bad Sobernheim|RP|18|49786|7652||
Bad Wünnenberg|NW|262|51521|8696||
Bad Zwesten|HE|309|51050|9183||
Badel|ST|5|52732|11316||
Badendorf|SH|172|53867|10567||
Badenhard|RP|282|50117|7633||
Badenheim|RP|204|49833|7967||
Badersleben|ST|125|51985|10890||
Badingen|BB|246|52999|13252||
Badingen|ST|326|52609|11642||
Badow|MV|239|53612|11120||
Badra|TH|176|51407|10974||
Baek|BB|270|53163|11916||
Bagenz|BB|321|51645|14433||
Bahren|BB|76|51700|13717||
Bahrenfleth|SH|171|53871|9440||
Bahrenhof|SH|170|53883|10383||
Bahretal|SN|332|50888|13900||
Baierbach|BY|181|48417|12200||
Baiern|BY|72|47950|11900||
Balderschwang|BY|243|47467|10100||
Baldham|BY|72|48115|11796||
Baldringen|RP|340|49617|6683||
Balduinstein|RP|284|50350|7967||
Balesfeld|RP|75|50100|6533||
Balgheim|BW|341|48067|8767||
Balgstädt|ST|42|51205|11733||
Ballendorf|BW|2|48554|10077||
Ballerstedt|ST|326|52732|11711||
Ballhausen|TH|347|51150|10883||
Ballrechten-Dottingen|BW|39|47858|7692||
Ballstedt|TH|364|51050|11217||
Ballstädt|TH|110|51033|10717||
Balow|MV|193|53266|11716||
Baltrum|NI|15|53728|7371||
Balzheim|BW|2|48183|10083||
Bamme|BB|126|52583|12434||
Bandau|ST|5|52672|11110||
Bandelin|MV|354|53964|13374||
Bandenitz|MV|193|53466|11162||
Bannberscheid|RP|369|50472|7837||
Bansin|MV|354|53967|14150||
Bantin|MV|193|53549|10972||
Banzin|MV|193|53409|10913||
Barbelroth|RP|334|49099|8069||
Barchfeld|TH|360|50800|10300||
Barenthin|BB|270|52924|12234||
Bargenstedt|SH|161|54100|9150||
Bargischow|MV|354|53832|13756||
Bargstall|SH|168|54267|9467||
Bargstedt|SH|168|54167|9767||
Bargum|SH|164|54700|8950||
Barkenholm|SH|161|54233|9183||
Barkow|MV|193|53466|12179||
Barleben Barleben|ST|44|52200|11633||
Barleben Ebendorf|ST|44|52183|11567||
Barleben Meitzendorf|ST|44|52200|11567||
Barlt|SH|161|54017|9050||
Barmissen|SH|167|54200|10183||
Barneberg|ST|44|52122|11076||
Barnekow|MV|239|53866|11373||
Barnin|MV|193|53596|11696||
Barnitz|SH|172|53800|10500||
Barnstedt|NI|197|53133|10367||
Barsbek|SH|167|54400|10317||
Barsdorf|BB|246|53102|13288||
Bartelshagen II|MV|355|54302|12583||
Bartensleben|ST|44|52241|11134||
Bartow|MV|209|53817|13346||
Barum|NI|344|53050|10517||
Barweiler|RP|0|50367|6867||
Basberg|RP|356|50300|6600||
Basdorf|BB|22|52713|13439||
Basdorf|BB|261|53091|12731||
Basedow|MV|209|53698|12681||
Basedow|SH|163|53417|10583||
Basthorst|SH|163|53577|10474||
Battenberg (Pfalz)|RP|16|49532|8139||
Battweiler|RP|335|49278|7464||
Bauerbach|TH|307|50498|10391||
Bauler|RP|0|50333|6883||
Bauler|RP|75|49967|6200||
Baumersroda|ST|42|51261|11757||
Baumgarten|MV|292|53812|11878||
Baustert|RP|75|49978|6390||
Bayerfeld-Steckweiler|RP|66|49683|7800||
Bebensee|SH|170|53883|10300||
Bebertal|ST|44|52233|11350||
Becheln|RP|284|50293|7718||
Bechenheim|RP|7|49729|8003||
Becherbach|RP|18|49650|7683||
Becherbach bei Kirn|RP|18|49750|7500||
Bechhofen|BY|12|49163|10556||
Bechstedt|TH|301|50667|11167||
Bechstedtstraß|TH|364|50950|11200||
Beckeln|NI|252|52867|8583||
Bedburg-Hau|NW|157|51767|6167||
Bedesbach|RP|175|49568|7458||
Beelitz|ST|326|52688|11954||
Beendorf|ST|44|52243|11087||
Beeskow Bornow|BB|249|52167|14200||
Beeskow Kohlsdorf|BB|249|52167|14200||
Beeskow Krügersdorf|BB|249|52150|14333||
Beeskow Neuendorf|BB|249|52183|14233||
Beeskow Oegeln|BB|249|52183|14283||
Beeskow Radinkendorf|BB|249|52217|14267||
Beeskow Schneeberg|BB|249|52167|14333||
Beestland|MV|209|53935|12929||
Beetzendorf Gischau|ST|5|52733|11100||
Beetzsee|BB|269|52483|12561||
Beetzseeheide|BB|269|52492|12612||
Beggerow|MV|209|53828|13053||
Behlendorf|SH|163|53700|10667||
Behnkendorf|MV|355|54200|13136||
Behnsdorf|ST|44|52316|11152||
Behren-Lübchin|MV|292|54029|12665||
Behrendorf|SH|164|54567|9217||
Behrendorf|ST|326|52826|11960||
Behrenhoff|MV|354|54005|13390||
Behrensdorf|SH|167|54350|10605||
Behringen|TH|360|51022|10510||
Behrungen|TH|307|50411|10415||
Beichlingen|TH|333|51233|11258||
Beidendorf|MV|239|53828|11388||
Beidenfleth|SH|171|53879|9413||
Beiersdorf-Freudenberg|BB|218|52697|13801||
Beiersdorf-Freudenberg Beiersdorf|BB|218|52693|13783||
Beiersdorf-Freudenberg Freudenberg|BB|218|52701|13820||
Beierstedt|NI|132|52074|10858||
Beilingen|RP|75|49950|6667||
Beilngries|BY|74|49034|11474||
Beilstein|RP|51|50117|7250||
Beinerstadt|TH|136|50467|10600||
Beinhausen|RP|356|50267|6883||
Bekdorf|SH|171|53939|9423||
Bekmünde|SH|171|53925|9446||
Bekond|RP|340|49850|6800||
Belau|SH|167|54098|10258||
Beldorf|SH|168|54133|9350||
Belg|RP|282|49983|7300||
Belgweiler|RP|282|49950|7483||
Bellin|MV|292|53709|12189||
Belling|MV|354|53547|13970||
Bellingen|RP|369|50600|7900||
Bellingen|ST|326|52513|11830||
Bellstedt|TH|176|51267|10783||
Belrieth|TH|307|50533|10500||
Belsch|MV|193|53327|11205||
Belsdorf|ST|44|52340|11147||
Belum|NI|54|53817|9000||
Belzig|BB|269|52133|12600||
Bendeleben|TH|176|51373|11007||
Bendelin|BB|270|52910|12169||
Bendfeld|SH|167|54367|10417||
Bendorf|SH|168|54083|9383||
Bengel|RP|28|50017|7067||
Benitz|MV|292|53976|12102||
Benkendorf|ST|5|52790|11267||
Bennhausen|RP|66|49617|7983||
Bennin|MV|193|53446|10885||
Benz|MV|239|53911|11585||
Benz|MV|354|53941|14072||
Benzweiler|RP|282|50017|7600||
Bereborn|RP|356|50283|6967||
Berenbach|RP|356|50233|6950||
Berenbrock|ST|44|52420|11307||
Berg|BW|272|47817|9600||
Berg|BY|324|47967|11354||
Berg|RP|284|50254|7811||
Berg bei Neumarkt in der Oberpfalz|BY|229|49332|11440||
Berge|BB|126|52620|12795||
Berge|BB|270|53233|11867||
Berge|ST|5|52552|11369||
Bergen|RP|31|49783|7417||
Bergen (Dumme)|NI|196|52890|10942||
Bergen (Dumme) Banzau|NI|196|52888|10935||
Bergen (Dumme) Belau|NI|196|52876|10948||
Bergen (Dumme) Bergen|NI|196|52891|10957||
Bergen (Dumme) Brüchauer Mühle|NI|196|52907|10946||
Bergen (Dumme) Jiggel|NI|196|52908|10962||
Bergen (Dumme) Malsleben|NI|196|52874|10923||
Bergen (Dumme) Nienbergen|NI|196|52861|10944||
Bergen (Dumme) Spithal|NI|196|52905|10913||
Bergen (Dumme) Wöhningen|NI|196|52898|10927||
Bergenhausen|RP|282|50017|7567||
Bergenhusen|SH|169|54383|9317||
Bergerdamm|BB|126|52656|12804||
Bergewöhrden|SH|161|54317|9217||
Bergfeld|NI|108|52544|10845||
Bergfelde|BB|246|52673|13319||
Berghausen|RP|284|50259|8007||
Bergheim|BY|228|48761|11257||
Bergholz|MV|354|53443|14168||
Bergholz-Rehbrücke|BB|269|52347|13105||
Berghülen Bühlenhausen|BW|2|48460|9781||
Berghülen Treffensbuch|BW|2|48480|9794||
Bergisdorf|ST|42|51032|12118||
Berglangenbach|RP|31|49600|7250||
Berglen|BW|278|48867|9467||
Berglicht|RP|28|49787|6966||
Bergweiler|RP|28|49967|6817||
Beringstedt|SH|168|54117|9533||
Berka vor der Hainich|TH|360|51050|10383||
Berka/Werra|TH|360|50950|10083||
Berkach|TH|307|50437|10398||
Berkatal|HE|366|51233|9917||
Berkau|ST|326|52638|11489||
Berkholz-Meyenburg|BB|343|53050|14217||
Berkoth|RP|75|50044|6340||
Berlin Friedrichshain|BE|27|52513|13453||
Berlin Kreuzberg|BE|27|52496|13408||
Berlingen|RP|356|50239|6719||
Bermbach|TH|307|50678|10596||
Bermel|RP|208|50283|7083||
Bermersheim|RP|7|49682|8224||
Bermersheim vor der Höhe|RP|7|49778|8099||
Bernau|BB|22|52682|13596||
Berndorf|RP|356|50305|6697||
Berndroth|RP|284|50237|7969||
Berne|NI|368|53181|8482||
Bernried|BY|362|47866|11294||
Bernstorf|MV|239|53829|11117||
Bernterode (bei Heilbad Heiligenstadt)|TH|73|51300|10150||
Bernterode, Untereichsfeld|TH|73|51383|10467||
Berod bei Höchstenbach|RP|4|50648|7693||
Berod bei Wallmerod|RP|369|50483|7933||
Berscheid|RP|75|49983|6233||
Berschweiler|RP|31|49675|7341||
Bersteland|BB|56|51942|13776||
Bersteland Freiwalde|BB|56|51958|13746||
Bersteland Niewitz|BB|56|51937|13786||
Bersteland Reichwalde|BB|56|51927|13726||
Berthelsdorf|SN|115|51028|14757||
Bertingen|ST|44|52350|11836||
Bertkow|ST|326|52724|11906||
Berzhahn|RP|369|50540|8007||
Berzhausen|RP|4|50667|7567||
Berßel|ST|125|51954|10758||
Besandten|BB|270|53090|11293||
Bescheid|RP|340|49750|6883||
Beschendorf|SH|165|54183|10867||
Besdorf|SH|171|54050|9360||
Beselich|HE|188|50458|8146||
Besenthal|SH|163|53533|10733||
Beseritz|MV|209|53702|13457||
Besitz|MV|193|53343|10859||
Bessenbach|BY|13|49969|9269||
Bethau|ST|373|51675|12998||
Bethenhausen|TH|112|50933|12200||
Betteldorf|RP|356|50250|6750||
Betten|BB|76|51627|13767||
Bettendorf|RP|284|50233|7869||
Bettenfeld|RP|28|50085|6760||
Betzenstein|BY|24|49682|11418||
Betzenweiler|BW|29|48117|9567||
Betzweiler-Wälde|BW|97|48367|8483||
Beucha|SN|184|51323|12562||
Beulich|RP|282|50183|7450||
Beuren|RP|51|50100|7083||
Beuren (Hochwald)|RP|340|49733|6917||
Beuron|BW|316|48050|8967||
Beuster|ST|326|52940|11786||
Beutel|BB|343|53114|13389||
Beveringen|BB|270|53151|12221||
Bevern|SH|166|53756|9771||
Beyernaumburg|ST|206|51474|11394||
Bias|ST|11|51926|12086||
Biberach|BW|255|48333|8033||
Biberach an der Riß Bergerhausen|BW|29|48101|9813||
Bibertal|BY|117|48400|10200||
Bibow|MV|239|53784|11642||
Bibra|TH|298|50804|11547||
Bibra|TH|307|50470|10439||
Biburg, Gemeinde Gars am Inn|BY|221|48179|12304||
Bickenbach|RP|282|50126|7528||
Bickendorf|RP|75|50033|6500||
Biebelnheim|RP|7|49797|8171||
Biebelsheim|RP|18|49867|7933||
Bieberehren|BY|380|49517|10009||
Biebergemünd|HE|199|50181|9286||
Biebern|RP|282|49983|7450||
Biebersdorf|BB|56|51985|13974||
Biebertal|HE|107|50618|8602||
Biebrich|RP|284|50304|7950||
Biederbach|BW|78|48200|8033||
Biedershausen|RP|335|49317|7483||
Biedesheim|RP|66|49605|8107||
Biendorf|ST|305|51751|11848||
Bienstädt|TH|110|51017|10850||
Biersdorf|RP|75|50015|6451||
Bierstedt|ST|5|52729|11025||
Biesdorf|RP|75|49883|6300||
Biesenbrow|BB|343|53120|14013||
Biesendahlshof|BB|343|53196|14209||
Biesenrode|ST|206|51606|11386||
Bilkheim|RP|369|50498|7948||
Billensbach|BW|131|49062|9367||
Billroda|ST|42|51200|11456||
Bilsen|SH|166|53767|9883||
Bilzingsleben|TH|333|51283|11067||
Bimöhlen|SH|170|53933|9950||
Binde|ST|5|52854|11385||
Bindow|BB|56|52284|13743||
Binningen|RP|51|50206|7246||
Binz|MV|355|54383|13617||
Birgel|RP|356|50317|6617||
Birgland|BY|9|49417|11633||
Birkenbeul|RP|4|50733|7617||
Birkenfelde|TH|73|51350|10017||
Birkenhördt|RP|334|49117|7933||
Birkenhügel|TH|299|50433|11750||
Birkheim|RP|282|50117|7617||
Birkholz|ST|326|52416|11839||
Birkigt|TH|301|50669|11485||
Birkweiler|RP|334|49203|8038||
Birnbach|RP|4|50700|7583||
Birtlingen|RP|75|49950|6483||
Birx|TH|307|50533|10050||
Bischdorf|BB|247|51799|13970||
Bischheim|RP|66|49670|8033||
Bischofrod|TH|136|50550|10650||
Bischofroda|TH|360|51056|10364||
Bischofrode|ST|206|51487|11532||
Bismark|MV|354|53456|14317||
Bissee|SH|168|54183|10117||
Bissersheim|RP|16|49536|8204||
Bistensee|SH|168|54400|9700||
Bisterschied|RP|66|49650|7750||
Bitterfeld|ST|11|51618|12307||
Bittkau|ST|326|52413|11964||
Bitzen|RP|4|50800|7683||
Blankenberg|MV|193|53770|11711||
Blankenberg|TH|299|50403|11716||
Blankenburg|TH|347|51200|10750||
Blankenfelde|BB|336|52337|13412||
Blankenhagen|MV|292|54168|12344||
Blankenhof|MV|209|53578|13131||
Blankensee|MV|354|53512|14306||
Blankenstein|TH|299|50402|11699||
Blaubach|RP|175|49567|7400||
Blaubeuren Asch|BW|2|48438|9820||
Blaubeuren Gerhausen|BW|2|48400|9800||
Blaubeuren Seißen|BW|2|48417|9745||
Blaubeuren Sonderbuch|BW|2|48417|9812||
Blaubeuren Wennenden|BW|2|48438|9745||
Blaustein|BW|2|48418|9911||
Bleckhausen|RP|356|50133|6783||
Blesewitz|MV|354|53824|13615||
Bleyen-Genschmar|BB|218|52602|14565||
Bleyen-Genschmar Bleyen|BB|218|52588|14610||
Bleyen-Genschmar Genschmar|BB|218|52616|14519||
Bliesdorf Bliesdorf|BB|218|52700|14150||
Bliesdorf Kunersdorf|BB|218|52675|14158||
Bliesdorf Metzdorf|BB|218|52659|14176||
Bliestorf|SH|163|53767|10600||
Blievenstorf|MV|193|53362|11666||
Blomesche Wildnis|SH|171|53800|9417||
Blossin|BB|56|52257|13799||
Blumberg|BB|22|52636|13685||
Blumberg|BB|343|53206|14152||
Blumenhagen|MV|354|53532|13875||
Blumenholz|MV|209|53414|13120||
Blumenow|BB|246|53100|13251||
Blumenthal|SH|168|54233|10000||
Blunk|SH|170|54009|10314||
Bobeck|TH|298|50903|11793||
Bobenheim am Berg|RP|16|49524|8151||
Bobenthal|RP|335|49067|7867||
Boberow|BB|270|53146|11615||
Boblitz|BB|247|51841|13983||
Bobritzsch|SN|217|50900|13444||
Bobzin|MV|193|53479|11147||
Bochow|BB|269|52381|12793||
Bocka|TH|112|50817|11967||
Bockelnhagen|TH|73|51564|10422||
Bockhorn Adelheidsgroden|NI|99|53446|8062||
Bockhorn Blauhand|NI|99|53445|8022||
Bockhorn Bockhorn|NI|99|53393|8016||
Bockhorn Bockhornerfeld|NI|99|53351|8016||
Bockhorn Bredehorn|NI|99|53340|7958||
Bockhorn Ellenserdammersiel|NI|99|53434|8052||
Bockhorn Goelriehenfeld|NI|99|53306|7998||
Bockhorn Grabstede|NI|99|53365|7994||
Bockhorn Jührdenerfeld|NI|99|53329|7997||
Bockhorn Kranenkamp|NI|99|53403|8034||
Bockhorn Moorwinkelsdamm|NI|99|53324|7962||
Bockhorn Osterforde|NI|99|53376|8033||
Bockhorn Petersgroden|NI|99|53453|8063||
Bockhorn Steinhausen|NI|99|53415|8034||
Boddin|MV|193|53577|11104||
Boddin|MV|292|53937|12647||
Boddin-Langnow|BB|270|53100|12278||
Bodelwitz|TH|299|50688|11622||
Boden|RP|369|50386|7825||
Bodenbach|RP|356|50317|6850||
Bodenrode-Westhausen|TH|73|51400|10200||
Bodensee|NI|116|51606|10133||
Boen|NI|183|53147|7267||
Bogel|RP|284|50189|7800||
Bohmstedt|SH|164|54583|9050||
Boiensdorf|MV|239|54017|11561||
Boitze|NI|197|53150|10750||
Boitzenburger Land|BB|343|53255|13587||
Bokel|SH|166|53867|9733||
Bokel|SH|168|54214|9795||
Bokelrehm|SH|171|54038|9386||
Bokensdorf|NI|108|52500|10717||
Bokhorst|SH|171|54067|9400||
Boksee|SH|167|54233|10133||
Boldekow|MV|354|53724|13594||
Bollberg|TH|298|50883|11800||
Bollenbach|RP|31|49833|7350||
Bollewick|MV|209|53354|12577||
Bolschwitz|BB|247|51748|14029||
Boltenhagen|MV|239|53983|11217||
Boms|BW|272|47976|9516||
Bondelum|SH|164|54567|9267||
Bonerath|RP|340|49683|6767||
Bonese|ST|5|52816|10842||
Bongard|RP|356|50300|6833||
Boock|MV|354|53491|14245||
Boock|ST|326|52788|11540||
Boos|RP|18|49800|7717||
Boos|RP|208|50317|7017||
Borchen|NW|262|51668|8723||
Boren|SH|169|54615|9821||
Borgdorf-Seedorf|SH|168|54167|9883||
Borgsdorf|BB|246|52713|13277||
Borgsum|SH|164|54701|8457||
Borgwedel|SH|169|54500|9667||
Bork-Lellichow|BB|261|53033|12450||
Borkow|MV|193|53664|11950||
Borler|RP|356|50317|6833||
Born|ST|44|52376|11471||
Bornhagen|TH|73|51333|9950||
Bornheim|RP|7|49783|8060||
Bornholt|SH|168|54100|9333||
Bornitz|ST|42|51088|12172||
Bornsen|ST|5|52718|10916||
Bornstedt|ST|44|52180|11358||
Bornstedt|ST|206|51483|11483||
Bornum|ST|11|51980|12204||
Borod|RP|369|50668|7710||
Borsfleth|SH|171|53833|9433||
Borstel|SH|170|53968|9800||
Borstorf|SH|163|53617|10567||
Borxleben|TH|176|51400|11233||
Bosbüll|SH|164|54817|8867||
Bosenbach|RP|175|49540|7530||
Botenheim|BW|131|49065|9064||
Bothenheilingen|TH|347|51183|10617||
Bothkamp|SH|167|54200|10133||
Bottenbach|RP|335|49183|7500||
Bottmersdorf|ST|44|52030|11429||
Boxberg|RP|356|50267|6883||
Boßdorf|ST|373|51989|12685||
Braak|SH|172|53610|10245||
Brachstedt|ST|300|51571|12051||
Brachtendorf|RP|51|50233|7233||
Brachttal|HE|199|50317|9283||
Brachwitz|ST|300|51537|11869||
Braderup|SH|164|54835|8890||
Brahlstorf|MV|193|53364|10952||
Brake|NI|368|53325|8465||
Bralitz|BB|218|52835|14006||
Brambach|ST|61|51878|12148||
Brammer|SH|168|54200|9767||
Bramstedtlund|SH|164|54850|9067||
Branderoda|ST|300|51267|11767||
Brandhorst|ST|373|51809|12410||
Brandscheid|RP|75|50220|6308||
Brandscheid|RP|369|50561|7920||
Braunfels Altenkirchen|HE|178|50472|8407||
Braunfels Bonbaden|HE|178|50503|8428||
Braunfels Braunfels|HE|178|50517|8383||
Braunfels Neukirchen|HE|178|50484|8438||
Braunfels Philippstein|HE|178|50492|8376||
Braunfels Tiefenbach|HE|178|50534|8333||
Braunichswalde|TH|112|50800|12217||
Braunschwende|ST|206|51590|11242||
Braunsdorf|TH|112|50736|11914||
Braunshorn|RP|282|50083|7517||
Braunweiler|RP|18|49867|7750||
Brauweiler|RP|18|49817|7500||
Brebel|SH|169|54633|9750||
Brechen|HE|188|50356|8178||
Brecht|RP|75|49983|6433||
Breddenberg|NI|79|52955|7611||
Bredenfelde|MV|209|53602|12956||
Bredereiche|BB|246|53137|13243||
Bredow|BB|126|52589|12927||
Breechen|MV|354|53932|13354||
Breege|MV|355|54615|13363||
Breesen|MV|209|53630|13166||
Breesen|MV|355|54048|12691||
Breest|MV|209|53790|13335||
Bregenstedt|ST|44|52254|11223||
Breit|RP|28|49776|6906||
Breitbrunn am Chiemsee|BY|291|47890|12400||
Breitenau|BB|76|51686|13724||
Breitenau|RP|369|50498|7691||
Breitenbach|RP|175|49433|7267||
Breitenbach|ST|42|51004|12075||
Breitenbach|ST|206|51542|11118||
Breitenbach|TH|73|51405|10338||
Breitenbach am Herzberg|HE|135|50775|9516||
Breitenberg|SH|171|53924|9635||
Breitenbrunn|BY|229|49084|11620||
Breitenfeld|SN|185|51404|12342||
Breitenfeld|ST|5|52569|11253||
Breitenhagen|ST|305|51923|11949||
Breitenheim|RP|18|49700|7633||
Breitenstein|ST|206|51620|10946||
Breitenthal|RP|31|49800|7333||
Breitingen|BW|2|48517|9992||
Breitscheid|RP|204|50050|7700||
Breitscheid|RP|235|50582|7444||
Breitungen|ST|206|51498|11052||
Bremberg|RP|284|50306|7920||
Bremm|RP|51|50100|7117||
Bremsnitz|TH|298|50799|11772||
Brenitz|BB|76|51702|13601||
Brenk|RP|0|50433|7183||
Brenz|MV|193|53383|11666||
Bresegard|MV|193|53299|11336||
Brest|NI|323|53450|9383||
Bretleben|TH|176|51333|11233||
Bretnig-Hauswalde|SN|23|51150|14083||
Bretsch|ST|326|52840|11630||
Bretthausen|RP|369|50667|8067||
Brettin|ST|147|52426|12182||
Breuberg|HE|248|49800|9067||
Breunigweiler|RP|66|49567|7967||
Brevörde|NI|142|51917|9417||
Breydin|BB|22|52769|13815||
Brickeln|SH|161|54017|9233||
Brieden|RP|51|50183|7267||
Briedern|RP|51|50100|7200||
Briesen|BB|56|52053|13713||
Briesen|BB|321|51816|14244||
Briesen (Mark)|BB|249|52325|14300||
Briesen (Mark) Biegen|BB|249|52317|14367||
Briesen (Mark) Briesen (Mark)|BB|249|52333|14283||
Briesensee|BB|56|51956|14005||
Brietzig|MV|354|53467|13900||
Brigachtal|BW|311|48017|8467||
Briggow|MV|209|53621|12985||
Brimingen|RP|75|49970|6364||
Brinjahe|SH|168|54167|9633||
Brinkum|NI|183|53267|7567||
Bristow|MV|292|53712|12626||
Brockscheid|RP|356|50133|6850||
Brodenbach|RP|208|50233|7450||
Brodersby|SH|168|54633|9983||
Brodersby|SH|169|54533|9717||
Brodersdorf|SH|167|54383|10250||
Brohl|RP|51|50219|7280||
Brohm|MV|209|53608|13595||
Brombachtal|HE|248|49732|8962||
Bronkow|BB|247|51667|13917||
Broock|MV|193|53466|12108||
Bruch|RP|28|49957|6782||
Bruchertseifen|RP|4|50750|7717||
Bruchhagen|BB|343|53081|13975||
Bruchhausen|RP|235|50600|7250||
Bruchstedt|TH|347|51183|10783||
Bruchweiler|RP|31|49798|7226||
Brudersdorf|MV|209|53954|12879||
Brunau|ST|5|52748|11468||
Brunn|BY|275|49100|11900||
Brunnen|BY|228|48629|11309||
Brunnhartshausen|TH|360|50683|10117||
Brunow|MV|193|53262|11810||
Brunsbek|SH|172|53600|10267||
Brunsmark|SH|163|53617|10733||
Brunstorf|SH|163|53493|10425||
Bruschied|RP|18|49833|7400||
Brusendorf|BB|56|52310|13511||
Brädikow|BB|126|52690|12650||
Bräsen|ST|373|51965|12376||
Bräunrode|ST|206|51642|11405||
Bröbberow|MV|292|53964|12052||
Bröckau|ST|42|50964|12213||
Bröckel|NI|46|52516|10215||
Bröthen|SH|163|53480|10668||
Brücken|ST|206|51444|11198||
Brücktal|RP|356|50317|6983||
Brüheim|TH|110|51000|10583||
Brünn|TH|136|50448|10856||
Brünzow|MV|354|54104|13565||
Bubach|RP|282|50067|7550||
Bubenheim|RP|66|49628|8118||
Bubenheim|RP|204|49922|8080||
Buborn|RP|175|49633|7550||
Buch|RP|282|50076|7389||
Buch|RP|284|50200|7867||
Buch|ST|326|52486|11946||
Buch am Erlbach|BY|181|48448|12036||
Buch am Wald|BY|12|49330|10335||
Bucha|ST|42|51236|11507||
Bucha|TH|299|50633|11700||
Buchen (Odenwald)|BW|226|49520|9324||
Buchet|RP|75|50233|6317||
Buchfart|TH|364|50921|11332||
Buchhain|BB|76|51645|13390||
Buchheim|BW|341|48010|8986||
Buchhofen|BY|59|48697|12925||
Buchholz|BB|270|53118|12184||
Buchholz|MV|209|53274|12644||
Buchholz|NI|306|52226|9128||
Buchholz|SH|163|53733|10750||
Buchholz|ST|326|52540|11790||
Buchholz|TH|237|51533|10867||
Buchholz (Aller)|NI|128|52676|9667||
Buchholz (Westerwald)|RP|235|50687|7395||
Buchhorst|SH|163|53386|10566||
Buckautal|BB|269|52233|12322||
Buddenhagen|MV|354|54004|13692||
Budenbach|RP|282|50033|7567||
Bugewitz|MV|354|53789|13832||
Buggenhagen|MV|354|53922|13863||
Buhla|TH|73|51433|10433||
Buhlenberg|RP|31|49655|7120||
Buhlendorf|ST|11|52032|12038||
Buko|ST|373|51943|12408||
Bullenkuhlen|SH|166|53767|9750||
Bunderhee|NI|183|53217|7299||
Bundorf|BY|127|50217|10517||
Bunsoh|SH|161|54165|9320||
Burbach|RP|75|50108|6518||
Burg|RP|75|49967|6350||
Burg|ST|147|52267|11863||
Burg (Mosel)|RP|28|50017|7117||
Burg Unter-Falkenstein|BY|291|47704|12105||n
Burgdorf|NI|375|52144|10218||
Burgen|RP|28|49883|7000||
Burgen|RP|208|50211|7390||
Burghausen|SN|185|51357|12264||
Burgholzhausen|ST|42|51135|11519||
Burgkemnitz|ST|11|51684|12401||
Burglahr|RP|4|50618|7497||
Burgscheidungen|ST|42|51247|11642||
Burgsdorf|ST|206|51577|11651||
Burgsponheim|RP|18|49833|7717||
Burgstall|ST|44|52408|11697||
Burgstein|SN|353|50417|12017||
Burgwald|HE|357|51000|8750||
Burgwalde|TH|73|51383|10050||
Burgwall|BB|246|53049|13302||
Burgwedel|NI|276|52503|9860||
Burkersroda|ST|42|51177|11641||
Burrweiler|RP|334|49248|8078||
Burscheid|RP|75|50037|6352||
Burtscheid|RP|28|49733|6950||
Burweg|NI|323|53625|9266||
Buschkuhnsdorf|ST|373|51813|13146||
Buschvitz|MV|355|54430|13471||
Busdorf|SH|169|54491|9550||
Buseck|HE|107|50615|8783||
Busenhausen|RP|4|50717|7633||
Busenwurth|SH|161|54041|9038||
Butzen|BB|56|51934|14168||
Butzow|MV|354|53835|13646||
Buxheim|BY|74|48807|11292||
Byhleguhre|BB|56|51879|14174||
Byhlen|BB|56|51909|14186||
Bäk|SH|163|53717|10783||
Bälau|SH|163|53617|10617||
Bärenbach|RP|18|49750|7450||
Bärenbach|RP|282|49950|7300||
Bärenklau|BB|321|51938|14567||
Bärenthal|BW|341|48067|8933||
Bärweiler|RP|18|49733|7600||
Böbingen|RP|334|49284|8237||
Böbrach|BY|274|49056|13035||
Böchingen|RP|334|49237|8093||
Böddensell|ST|44|52363|11245||
Böel|SH|169|54650|9717||
Böhen|BY|348|47883|10300||
Böhlen|TH|144|50588|11043||
Böhlendorf|MV|355|54067|12674||
Böhme|NI|128|52783|9467||
Böhmfeld|BY|74|48861|11368||
Böhnhusen|SH|168|54217|10067||
Böken|MV|239|53710|11328||
Böklund|SH|169|54600|9583||
Bölkendorf|BB|343|52951|14001||
Bölkow|MV|292|54006|11993||
Böllen|BW|194|47800|7841||
Böllenborn|RP|334|49100|7933||
Bölsberg|RP|369|50667|7917||
Bölsdorf|ST|326|52510|11926||
Börfink|RP|31|49683|7083||
Börm|SH|169|54400|9383||
Börnicke|BB|22|52663|13638||
Börnicke|BB|126|52686|12936||
Börrstadt|RP|66|49578|7942||
Börsborn|RP|175|49433|7400||
Börslingen|BW|2|48539|10063||
Börzow|MV|239|53860|11126||
Bösdorf|ST|44|52414|11072||
Bösleben-Wüllersleben|TH|144|50833|11067||
Böxlund|SH|169|54850|9183||
Büchel|TH|333|51250|11150||
Bückeburg Achum|NI|306|52287|9085||
Bückeburg Bergdorf|NI|306|52255|9062||
Bückeburg Bückeburg|NI|306|52264|9063||
Bückeburg Cammer|NI|306|52312|8997||
Bückeburg Evesen|NI|306|52282|8994||
Bückeburg Meinsen|NI|306|52297|9052||
Bückeburg Müsingen|NI|306|52270|9073||
Bückeburg Rusbend|NI|306|52312|9068||
Bückeburg Scheie|NI|306|52276|9054||
Bückeburg Warber|NI|306|52294|9061||
Büden|ST|147|52147|11827||
Büdesheim|RP|75|50217|6550||
Büdlich|RP|28|49783|6900||
Bühne|ST|125|51996|10640||
Bühnsdorf|SH|170|53883|10383||
Bühren|NI|116|51483|9683||
Bülkau|NI|54|53746|8978||
Bülow|MV|193|53592|11768||
Bülow|MV|239|53771|11026||
Bülow|MV|292|53729|12352||
Bülstedt|NI|294|53217|9150||
Bülstringen|ST|44|52317|11350||
Bülzig|ST|373|51894|12756||
Bünsdorf|SH|168|54367|9750||
Bürchau|BW|194|47774|7827||
Bürdenbach|RP|4|50604|7516||
Büste|ST|326|52690|11546||
Büsumer Deichhausen|SH|161|54133|8883||
Bütow|MV|209|53346|12484||
Büttel|SH|171|53900|9233||
Bützer|BB|126|52536|12300||
Caan|RP|369|50467|7617||
Caaschwitz|TH|112|50950|12000||
Cahnsdorf|BB|56|51850|13747||
Callbach|RP|18|49700|7700||
Cambs|MV|193|53697|11527||
Camin|MV|193|53464|10968||
Caminchen|BB|56|51953|14070||
Cammin|MV|209|53438|13302||
Cammin|MV|292|53990|12359||
Cappel|NI|54|53726|8570||
Carlsfeld, Erzgebirge|SN|86|50517|12600||
Carmzow-Wallmow|BB|343|53367|14068||
Casekirchen|ST|42|51066|11840||
Castell|BY|156|49742|10350||
Castrum|BY|338|47942|12505||
Cattenstedt|ST|125|51777|10968||
Charlottenberg|RP|284|50344|7881||
Chemnitz, Sachsen|SN|48|50833|12917||
Chiemsee|BY|291|47867|12417||
Christes|TH|307|50667|10483||
Christiansholm|SH|168|54317|9417||
Christinenthal|SH|171|54050|9533||
Chörau|ST|11|51816|12117||
Chüden|ST|5|52850|11233||
Clenze Bausen|NI|196|52968|10990||
Clenze Beseland|NI|196|52958|10961||
Clenze Braudel|NI|196|52983|10874||
Clenze Bussau|NI|196|52956|10991||
Clenze Bösen|NI|196|52934|10939||
Clenze Clenze|NI|196|52937|10957||
Clenze Dalitz|NI|196|52926|10971||
Clenze Gistenbeck|NI|196|52927|10984||
Clenze Gohlefanz|NI|196|52965|10899||
Clenze Granstedt|NI|196|52963|10995||
Clenze Groß Sachau|NI|196|52993|10996||
Clenze Guhreitzen|NI|196|52952|10979||
Clenze Kassau|NI|196|52913|10947||
Clenze Kloster|NI|196|52964|10902||
Clenze Korvin|NI|196|52948|10938||
Clenze Kussebode|NI|196|52922|11000||
Clenze Lefitz|NI|196|52946|10927||
Clenze Meußließen|NI|196|52940|10880||
Clenze Mützen|NI|196|52940|10938||
Clenze Prießeck|NI|196|52967|10974||
Clenze Quartzau|NI|196|52942|10895||
Clenze Reddereitz|NI|196|52966|10908||
Clenze Satkau|NI|196|52951|10884||
Clenze Schlannau|NI|196|52952|10898||
Clenze Seelwig|NI|196|52958|10953||
Clenze Vaddensen|NI|196|52980|10888||
Cobbel|ST|326|52393|11860||
Cobbelsdorf|ST|373|51961|12530||
Collenberg|BY|215|49744|9320||
Colnrade|NI|252|52833|8483||
Coppengrave|NI|137|51983|9733||
Cosa|ST|11|51696|12077||
Cramberg|RP|284|50342|7943||
Cramme|NI|375|52113|10447||
Cramonshagen|MV|239|53706|11275||
Crimla|TH|112|50800|12050||
Crinitzberg|SN|383|50567|12508||
Cronenberg|RP|175|49650|7617||
Crossen an der Elster|TH|298|50975|11978||
Crussow|BB|343|53000|14080||
Cröchern|ST|44|52389|11653||
Crölpa-Löbschütz|ST|42|51108|11733||
Cumlosen|BB|270|53033|11667||
Cursdorf|TH|301|50567|11133||
Cölpin|MV|209|53521|13435||
Cörmigk|ST|305|51727|11841||
Cösitz|ST|11|51649|12064||
Daasdorf am Berge|TH|364|50996|11262||
Dabergotz|BB|261|52903|12725||
Daberkow|MV|354|53840|13301||
Dabrun|ST|373|51833|12709||
Dachsbach|BY|232|49640|10706||
Dachsberg|BW|358|47730|8100||
Dachtmissen|NI|197|53254|10318||
Dackenheim|RP|16|49521|8187||
Dackscheid|RP|75|50117|6383||
Dadow|MV|193|53220|11488||
Dagebüll|SH|164|54729|8701||
Dahlem|NI|197|53200|10750||
Dahlem|RP|75|49917|6600||
Dahlen|ST|326|52560|11826||
Dahlewitz|BB|336|52321|13440||
Dahlheim|RP|284|50210|7696||
Dahlum|NI|375|52133|10850||
Dahlwitz-Hoppegarten|BB|218|52517|13667||
Dahmen|MV|292|53661|12581||
Dahmetal|BB|336|51907|13500||
Dahmker|SH|163|53583|10450||
Dahnen|RP|75|50067|6150||
Daiting|BY|65|48792|10905||
Dalberg|RP|18|49900|7733||
Dalberg-Wendelstorf|MV|239|53739|11272||
Daldorf|SH|170|54017|10250||
Daleiden|RP|75|50070|6184||
Dalkendorf|MV|292|53815|12502||
Dalldorf|SH|163|53435|10612||
Dambach|RP|31|49633|7133||
Dambeck|MV|193|53243|11767||
Damendorf|SH|168|54417|9733||
Damerow|MV|354|53442|13973||
Damflos|RP|340|49667|6983||
Damlos|SH|165|54250|10900||
Damm|MV|193|53440|11754||
Damm|MV|292|54009|12152||
Dammbach|BY|13|49858|9328||
Dammendorf|BB|249|52141|14416||
Dammfleth|SH|171|53909|9373||
Damnatz|NI|196|53136|11177||
Damnatz Barnitz|NI|196|53147|11170||
Damnatz Damnatz|NI|196|53135|11177||
Damnatz Jasebeck|NI|196|53162|11138||
Damnatz Kamerun|NI|196|53116|11186||
Damnatz Landsatz|NI|196|53152|11166||
Damscheid|RP|282|50100|7683||
Damsdorf|SH|170|54067|10317||
Damshagen|MV|239|53929|11154||
Danewitz|BB|22|52735|13666||
Dankerath|RP|0|50333|6817||
Dankerode|ST|125|51592|11140||
Dannau|SH|167|54241|10542||
Dannefeld|ST|5|52506|11140||
Dannenberg (Elbe)|NI|196|53090|11092||
Dannenberg (Elbe) Breese in der Marsch|NI|196|53110|11133||
Dannenberg (Elbe) Bückau|NI|196|53076|11112||
Dannenberg (Elbe) Dambeck|NI|196|53119|11124||
Dannenberg (Elbe) Dannenberg|NI|196|53092|11098||
Dannenberg (Elbe) Groß Heide|NI|196|53054|11145||
Dannenberg (Elbe) Gümse|NI|196|53114|11144||
Dannenberg (Elbe) Klein Heide|NI|196|53061|11133||
Dannenberg (Elbe) Liepehöfen|NI|196|53064|11118||
Dannenberg (Elbe) Lüggau|NI|196|53098|11076||
Dannenberg (Elbe) Nebenstedt|NI|196|53098|11127||
Dannenberg (Elbe) Neu Tramm|NI|196|53060|11056||
Dannenberg (Elbe) Niestedt|NI|196|53082|11058||
Dannenberg (Elbe) Penkefitz|NI|196|53137|11139||
Dannenberg (Elbe) Pisselberg|NI|196|53113|11075||
Dannenberg (Elbe) Prabstorf|NI|196|53070|11120||
Dannenberg (Elbe) Predöhlsau|NI|196|53121|11101||
Dannenberg (Elbe) Prisser|NI|196|53086|11070||
Dannenberg (Elbe) Riekau|NI|196|53072|11051||
Dannenberg (Elbe) Riskau|NI|196|53109|11032||
Dannenberg (Elbe) Schmarsau|NI|196|53087|11054||
Dannenberg (Elbe) Seedorf|NI|196|53119|11149||
Dannenberg (Elbe) Seybruch|NI|196|53103|11149||
Dannenberg (Elbe) Sipnitz|NI|196|53113|11165||
Dannenberg (Elbe) Soven|NI|196|53059|11120||
Dannenberg (Elbe) Splietau|NI|196|53093|11144||
Dannenberg (Elbe) Streetz|NI|196|53109|11059||
Dannenberg (Elbe) Tramm|NI|196|53064|11073||
Dannenberg (Elbe) Tripkau|NI|196|53105|11040||
Dannenfels|RP|66|49629|7944||
Dannenreich|BB|56|52314|13748||
Dannenwalde|BB|270|53027|12240||
Dannigkow|ST|147|52070|11874||
Danstedt|ST|125|51912|10886||
Dardesheim|ST|125|52006|10892||
Dargelin|MV|354|54014|13357||
Dargen|MV|354|53887|14066||
Darscheid|RP|356|50217|6883||
Darstein|RP|335|49150|7883||
Dasburg|RP|75|50050|6133||
Datzeroth|RP|235|50517|7417||
Datzetal|MV|209|53643|13467||
Daubach|RP|18|49850|7633||
Daubach|RP|369|50400|7850||
Dautmergen|BW|381|48242|8741||
Dautphetal|HE|207|50842|8554||
Dauwelshausen|RP|75|50000|6183||
Daxweiler|RP|18|49967|7750||
Dechow|MV|239|53720|10922||
Dedeleben|ST|125|52032|10892||
Dedenbach|RP|0|50483|7183||
Dederstedt|ST|206|51544|11689||
Deersheim|ST|125|51983|10781||
Deesbach|TH|301|50567|11150||
Deesen|RP|369|50511|7700||
Deetz|BB|269|52447|12772||
Deetz|ST|11|52051|12168||
Deggenhausertal|BW|33|47800|9400||
Dehlitz|ST|42|51230|12022||
Deimberg|RP|175|49633|7517||
Deinstedt|NI|294|53417|9233||
Deisenhofen bei München|BY|223|48018|11589||
Delitz am Berge|ST|300|51417|11900||
Dellstedt|SH|161|54233|9367||
Delve|SH|161|54300|9250||
Demerath|RP|356|50183|6950||
Demern|MV|239|53742|10986||
Demerthin|BB|270|52974|12293||
Demker|ST|326|52508|11852||
Demsin|ST|147|52433|12267||
Denkendorf|BY|74|48928|11457||
Denkte|NI|375|52150|10608||
Dennweiler-Frohnbach|RP|175|49583|7383||
Densborn|RP|356|50122|6601||
Densow|BB|343|53145|13378||
Derental|NI|142|51695|9432||
Dernbach|RP|334|49247|8005||
Dersau|SH|167|54118|10334||
Dersenow|MV|193|53382|10891||
Derwitz|BB|269|52403|12824||
Desloch|RP|18|49717|7633||
Dessau-Roßlau|ST|61|51833|12250||
Dessighofen|RP|284|50258|7772||
Detershagen|ST|147|52245|11811||
Dettenheim|BW|149|49172|8424||
Dettingen an der Iller|BW|29|48100|10117||
Dettmannsdorf|MV|355|54112|12529||
Detzem|RP|340|49817|6850||
Deudesfeld|RP|356|50103|6731||
Deuselbach|RP|28|49750|7050||
Deutschneudorf|SN|86|50617|13467||
Deyelsdorf|MV|355|54044|12822||
Dhronecken|RP|28|49717|6983||
Dichtelbach|RP|282|50009|7696||
Dickel|NI|62|52645|8472||
Dickendorf|RP|4|50733|7850||
Dickenschied|RP|282|49900|7417||
Dickesbach|RP|31|49717|7417||
Diebzig|ST|11|51865|11939||
Diedorf|TH|360|50662|10125||
Diedrichshagen|MV|354|54053|13476||
Diefenbach|RP|28|50033|6950||
Diekhof|MV|292|53866|12363||
Diekhusen-Fahrstedt|SH|161|53933|9017||
Dielkirchen|RP|66|49667|7817||
Dielmissen|NI|142|51971|9607||
Diemelsee|HE|357|51367|8800||
Diemelstadt|HE|357|51488|9008||
Diemitz|MV|209|53204|12836||
Dienethal|RP|284|50304|7778||
Diensdorf-Radlow|BB|249|52233|14050||
Dienstweiler|RP|31|49633|7183||
Diepenau|NI|236|52419|8718||
Diepensee|BB|336|52367|13517||
Diera-Zehren|SN|210|51200|13425||
Dierbach|RP|334|49081|8067||
Dierfeld|RP|28|50083|6883||
Dierhagen|MV|355|54300|12367||
Dierscheid|RP|28|49900|6750||
Diesbar-Seußlitz|SN|210|51273|13417||
Diestelow|MV|193|53550|12067||
Dieterode|TH|73|51300|10100||
Dietersdorf|ST|206|51529|11049||
Diethardt|RP|284|50167|7867||
Dietrichingen|RP|335|49183|7417||
Dietrichsdorf|ST|373|51859|12775||
Dietzenrode-Vatterode|TH|73|51308|10025||
Dietzhölztal|HE|178|50833|8317||
Dill|RP|282|49917|7350||
Dillendorf|RP|282|49917|7383||
Dillstädt|TH|307|50583|10533||
Dimbach|RP|335|49167|7900||
Dingdorf|RP|75|50150|6433||
Dingelstedt|ST|125|51977|10978||
Dingen|SH|161|53967|9117||
Dingsleben|TH|136|50433|10600||
Dintesheim|RP|7|49708|8143||
Dissen-Striesow|BB|321|51825|14283||
Ditscheid|RP|208|50300|7067||
Dittersdorf|TH|299|50650|11817||
Dittweiler|RP|175|49430|7336||
Divitz-Spoldershagen|MV|355|54325|12683||
Dobberkau|ST|326|52705|11606||
Dobbin-Linstow|MV|292|53617|12345||
Dobbin-Linstow Dobbin|MV|292|53617|12332||
Doberburg|BB|56|52005|14244||
Dobitschen|TH|3|50950|12283||
Dobritz|ST|11|52026|12226||
Dockendorf|RP|75|49917|6467||
Dockweiler|RP|356|50250|6783||
Dodenburg|RP|28|49917|6783||
Dodow|MV|193|53501|10998||
Dohm-Lammersdorf|RP|356|50267|6667||
Dohndorf|ST|11|51726|11874||
Dohr|RP|51|50129|7122||
Dohren|NI|124|53300|9700||
Dolgen|MV|292|53954|12262||
Dolgenbrodt|BB|56|52243|13769||
Dolgesheim|RP|204|49794|8257||
Dollart|NI|183|53254|7267||
Dolle|ST|44|52409|11625||
Dollenchen|BB|76|51608|13860||
Dollgen|BB|56|52018|14038||
Dollnstein|BY|74|48868|11073||
Dollrottfeld|SH|169|54633|9817||
Domnitz|ST|300|51631|11839||
Donndorf|TH|176|51294|11373||
Donsieders|RP|335|49265|7642||
Dorf Mecklenburg|MV|239|53850|11467||
Dorfchemnitz bei Sayda|SN|217|50767|13450||
Dorn-Dürkheim|RP|204|49769|8270||
Dorna|ST|373|51783|12711||
Dornbock|ST|11|51841|11883||
Dornburg|HE|188|50517|8017||
Dornburg|ST|147|52034|11880||
Dornburg|TH|298|51007|11663||
Dorndorf-Steudnitz|TH|298|51008|11675||
Dornheim|TH|144|50835|10994||
Dornholzhausen|RP|284|50270|7790||
Dornstadt Scharenstetten|BW|2|48515|9852||
Dornstedt|ST|300|51411|11746||
Dornum Dornum|NI|15|53646|7430||
Dornum Dornumergrode|NI|15|53671|7435||
Dornum Dornumersiel|NI|15|53677|7474||
Dornum Nesse|NI|15|53654|7377||
Dornum Neßmersiel|NI|15|53671|7356||
Dornum Roggenstede|NI|15|53632|7485||
Dornum Schwittersum|NI|15|53638|7439||
Dornum Westdorf|NI|15|53644|7321||
Dornum Westeraccum|NI|15|53650|7446||
Dornum Westeraccumersiel|NI|15|53671|7475||
Dornum Westerbur|NI|15|53658|7494||
Dorsel|RP|0|50383|6800||
Dorsheim|RP|18|49917|7867||
Dorst|ST|44|52379|11389||
Dorstadt|NI|375|52100|10567||
Drachhausen|BB|321|51890|14316||
Drackenstedt|ST|44|52155|11350||
Drackenstein|BW|114|48550|9683||
Drage|SH|164|54356|9158||
Drage|SH|171|54004|9519||
Dragensdorf|TH|299|50646|11834||
Dragun|MV|239|53708|11225||
Drahnsdorf|BB|56|51917|13583||
Draschwitz|ST|42|51099|12181||
Dreba|TH|299|50667|11750||
Drebber|NI|62|52650|8433||
Drebsdorf|ST|206|51482|11178||
Drechow|MV|355|54140|12800||
Drees|RP|356|50350|7000||
Dreetz|MV|292|53787|11969||
Dreggers|SH|170|53883|10350||
Drehnow|BB|321|51867|14367||
Dreifelden|RP|369|50591|7836||
Dreiheide|SN|238|51561|12889||
Dreileben|ST|44|52128|11332||
Dreilützow|MV|193|53534|11112||
Dreis-Brück|RP|356|50266|6792||
Dreisbach|RP|369|50617|7933||
Dreitzsch|TH|299|50733|11800||
Dreschvitz|MV|355|54403|13294||
Dresden Altfranken|SN|68|51041|13633||
Dresden Blasewitz|SN|68|51052|13807||
Dresden Friedrichstadt|SN|68|51059|13717||
Dresden Gompitz|SN|68|51050|13620||
Dresden Gompitz, Gompitz|SN|68|51046|13662||
Dresden Gompitz, Ockerwitz|SN|68|51057|13642||
Dresden Gompitz, Pennrich|SN|68|51050|13624||
Dresden Gompitz, Roitzsch|SN|68|51055|13607||
Dresden Gompitz, Steinbach|SN|68|51047|13604||
Dresden Gompitz, Unkersdorf|SN|68|51057|13590||
Dresden Gompitz, Zöllmen|SN|68|51041|13611||
Dresden Innere Altstadt|SN|68|51051|13737||
Dresden Langebrück|SN|68|51133|13850||
Dresden Striesen|SN|68|51043|13801||
Dresden Tolkewitz|SN|68|51035|13810||
Dreska|BB|76|51485|13538||
Drestedt|NI|124|53330|9757||
Drewelow|MV|354|53769|13577||
Drewitz|BB|321|51897|14510||
Drewitz|ST|147|52216|12165||
Drieschnitz-Kahsel|BB|321|51667|14475||
Driftsethe|NI|54|53383|8617||
Drogen|TH|3|50917|12317||
Drognitz|TH|301|50588|11572||
Drohndorf|ST|305|51717|11531||
Drosa|ST|11|51816|11906||
Droßdorf|ST|42|51008|12121||
Druxberge|ST|44|52156|11311||
Dröbischau|TH|301|50630|11073||
Drönnewitz|MV|193|53586|11039||
Duben|BB|56|51898|13807||
Duchroth|RP|18|49783|7733||
Duckow|MV|209|53705|12792||
Dunsum|SH|164|54733|8383||
Dunzweiler|RP|175|49416|7306||
Duppach|RP|356|50267|6567||
Durchhausen|BW|341|48040|8675||
Durrhausen|BY|291|48028|12310||
Duvensee|SH|163|53700|10567||
Dähre|ST|5|52798|10907||
Dätgen|SH|168|54183|9933||
Döberitz|BB|126|52522|12368||
Döbern|BB|321|51616|14598||
Döblitz|ST|300|51557|11829||
Döbris|ST|42|51117|12133||
Döbritschen|TH|364|50919|11476||
Döbritz|TH|299|50700|11650||
Döhren|ST|44|52342|11020||
Döllen|BB|270|52991|12185||
Döllingen|BB|76|51484|13588||
Dönitz|ST|5|52612|11046||
Dörfles-Esbach|BY|50|50283|11000||
Dörnbach|RP|66|49615|7792||
Dörnberg|RP|284|50326|7884||
Dörnick|SH|167|54167|10367||
Dörnitz|ST|147|52210|12199||
Dörphof|SH|168|54617|9967||
Dörpling|SH|161|54259|9305||
Dörpstedt|SH|169|54433|9367||
Dörrebach|RP|18|49945|7720||
Dörrmoschel|RP|66|49617|7750||
Dörscheid|RP|284|50100|7750||
Dörsdorf|RP|284|50246|8010||
Dörth|RP|282|50150|7583||
Döschnitz|TH|301|50617|11233||
Döschwitz|ST|42|51063|12057||
Döttesfeld|RP|235|50623|7549||
Dößel|ST|300|51615|11792||
Düben|ST|373|51928|12385||
Dübrichen|BB|76|51669|13472||
Düchelsdorf|SH|163|53733|10567||
Düdenbüttel|NI|323|53590|9350||
Dümpelfeld|RP|0|50433|6950||
Dünfus|RP|51|50217|7233||
Dünwald|TH|347|51322|10444||
Dürnau|BW|29|48060|9555||
Dürrenhofe|BB|56|52026|13949||
Dürrholz|RP|235|50589|7572||
Düsedau|ST|326|52764|11794||
Düvier|MV|354|54016|13069||
Ebenheim|TH|110|50975|10512||
Ebenshausen|TH|360|51083|10300||
Eberfing|BY|362|47792|11200||
Eberhardzell Füramoos|BW|29|47998|9893||
Eberhardzell Füramoos, Altbellamont|BW|29|48000|9906||
Eberholzen|NI|137|52050|9850||
Ebern|BY|127|50096|10798||
Ebersburg|HE|100|50455|9786||
Ebershausen|BY|117|48206|10316||
Ebersroda|ST|42|51251|11770||
Eberstedt|TH|364|51074|11579||
Ebertshausen|RP|284|50283|7983||
Ebrach|BY|21|49848|10497||
Ebsdorfergrund|HE|207|50726|8857||
Echternacherbrück|RP|75|49817|6433||
Echtershausen|RP|75|50017|6417||
Eckelsheim|RP|7|49800|7983||
Eckenroth|RP|18|49917|7783||
Eckental|BY|85|49583|11250||
Eckersweiler|RP|31|49567|7283||
Eckfeld|RP|28|50117|6850||
Ecklak|SH|171|53950|9267||
Ecklingerode|TH|73|51500|10317||
Eckstedt|TH|333|51071|11146||
Edermünde|HE|309|51212|9421||
Edertal|HE|357|51159|9092||
Edlau|ST|305|51667|11817||
Edling|BY|291|48056|12165||
Egesheim|BW|341|48117|8856||
Eggenstedt|ST|44|52102|11237||
Eggstedt|SH|161|54050|9267||
Eging am See|BY|263|48714|13271||
Eglfing|BY|362|47733|11183||
Egweil|BY|74|48783|11233||
Ehingen|BY|12|49087|10541||
Ehingen am Ries|BY|65|48964|10554||
Ehlenz|RP|75|50040|6471||
Ehndorf|SH|168|54050|9900||
Ehr|RP|284|50238|7785||
Ehra-Lessien|NI|108|52567|10800||
Ehrenberg|HE|100|50500|10000||
Ehrenberg|TH|136|50483|10650||
Ehrenkirchen|BW|39|47916|7752||
Ehweiler|RP|175|49517|7367||
Eich|RP|7|49750|8399||
Eiche|BB|22|52564|13589||
Eichelhardt|RP|4|50717|7700||
Eichen|RP|4|50633|7533||
Eichenbach|RP|0|50433|6817||
Eichenberg|TH|136|50550|10667||
Eichenberg|TH|298|50800|11533||
Eichholz-Drößig|BB|76|51608|13658||
Eichhorst|MV|209|53595|13498||
Eichstedt (Altmark)|ST|326|52683|11850||
Eichstegen|BW|272|47933|9500||
Eichstruth|TH|73|51300|10083||
Eickeloh|NI|128|52729|9607||
Eickendorf|ST|44|52367|11145||
Eilenstedt|ST|125|51983|11044||
Eilscheid|RP|75|50133|6383||
Eilsdorf|ST|125|51997|10994||
Eimersleben|ST|44|52222|11201||
Eimsheim|RP|204|49796|8289||
Eineborn|TH|298|50833|11867||
Einhaus|SH|163|53717|10733||
Einhausen|TH|307|50528|10462||
Einig|RP|208|50283|7283||
Einselthum|RP|66|49652|8125||
Einsiedel bei Chemnitz|SN|48|50770|12974||
Einöllen|RP|175|49617|7633||
Eisdorf|NI|116|51767|10167||
Eisenach|RP|75|49850|6517||
Eisenberg|BY|259|47614|10607||
Eisendorf|SH|168|54200|9867||
Eisenheim|BY|380|49883|10167||
Eisenhüttenstadt Diehlo|BB|249|52133|14600||
Eisenhüttenstadt Fürstenberg|BB|249|52150|14667||
Eisenhüttenstadt Schönfließ|BB|249|52150|14617||
Eisenschmitt|RP|28|50044|6723||
Eisighofen|RP|284|50233|8017||
Eitensheim|BY|74|48817|11317||
Eixen|MV|355|54161|12724||
Ekenis|SH|169|54626|9851||
Elbe-Parey|ST|147|52383|12017||
Elben|RP|4|50750|7833||
Elbenschwand|BW|194|47751|7830||
Elbingen|RP|369|50529|7910||
Elbingerode|NI|116|51659|10278||
Elbtal|HE|188|50500|8050||
Elchesheim-Illingen|BW|271|48933|8217||
Elchingen|BY|227|48450|10100||
Elchweiler|RP|31|49667|7200||
Eldenburg|BB|270|53114|11439||
Eldetal|MV|209|53275|12458||
Elend|ST|125|51745|10688||
Elisabeth-Sophien-Koog|SH|164|54517|8883||
Elleben|TH|144|50867|11083||
Ellenberg|RP|31|49650|7150||
Ellenberg|ST|5|52797|10970||
Ellenhausen|RP|369|50516|7725||
Ellenz-Poltersdorf|RP|51|50100|7233||
Ellerdorf|SH|168|54194|9839||
Ellern|RP|282|49982|7644||
Ellersleben|TH|333|51150|11317||
Ellhöft|SH|164|54883|8950||
Ellingshausen|TH|307|50550|10467||
Ellingstedt|SH|169|54475|9411||
Ellscheid|RP|356|50150|6917||
Ellweiler|RP|31|49617|7150||
Elmenhorst|MV|239|53993|11124||
Elmenhorst|MV|355|54214|13075||
Elmenhorst|SH|163|53546|10535||
Elmlohe|NI|54|53587|8742||
Elpersbüttel|SH|161|54072|9047||
Elskop|SH|171|53817|9483||
Elsnigk|ST|11|51791|12057||
Elstal|BB|126|52542|12988||
Elsterheide|SN|23|51500|14167||
Elxleben|TH|144|50867|11050||
Elztal|BW|226|49390|9211||
Elzweiler|RP|175|49583|7517||
Embühren|SH|168|54167|9583||
Emden|ST|44|52240|11281||
Emeringen|BW|2|48234|9518||
Emerkingen|BW|2|48212|9656||
Emleben|TH|110|50894|10703||
Emmelbaum|RP|75|50050|6267||
Emmendorf|NI|344|53020|10565||
Emmerthal|NI|122|52045|9400||
Emmerting|BY|6|48200|12767||
Emmerzhausen|RP|4|50700|8034||
Empfertshausen|TH|360|50667|10100||
Emseloh|ST|206|51502|11392||
Emsetal|TH|110|50892|10458||
Endlichhofen|RP|284|50202|7818||
Endorf|ST|125|51713|11375||
Endschütz|TH|112|50787|12136||
Engden|NI|111|52400|7183||
Enge-Sande|SH|164|54733|8967||
Engelbrechtsche Wildnis|SH|171|53783|9483||
Engelschoff|NI|323|53667|9333||
Engelstadt|RP|204|49904|8065||
Engersen|ST|5|52620|11342||
Engstingen|BW|280|48393|9305||
Engstingen Großengstingen|BW|280|48388|9285||
Engstingen Kleinengstingen|BW|280|48382|9282||
Engstingen Kohlstetten|BW|280|48406|9331||
Ensch|RP|340|49833|6833||
Ense|NW|317|51513|7949||
Ensheim|RP|7|49806|8116||
Enspel|RP|369|50617|7883||
Enzen|RP|75|49917|6367||
Epenwöhrden|SH|161|54110|9053||
Eppenberg|RP|51|50250|7067||
Eppenrod|RP|284|50405|7930||
Eppenschlag|BY|98|48889|13300||
Erbach|RP|282|50033|7683||
Erbenhausen|TH|307|50567|10150||
Erden|RP|28|49983|7017||
Erdesbach|RP|175|49574|7442||
Ergeshausen|RP|284|50272|7942||
Erharting|BY|221|48283|12583||
Erlabrunn|SN|86|50473|12707||
Erlbach-Kirchberg|SN|86|50767|12767||
Erlenbach|RP|106|49111|8187||
Erlenbach|RP|335|49113|7862||
Erlenbach bei Marktheidenfeld|BY|200|49819|9627||
Erlhof bei Rathsmannsdorf|BY|263|48677|13226||
Ermershausen|BY|127|50208|10626||
Ermsleben|ST|125|51732|11351||
Ernst|RP|51|50150|7233||
Ernzen|RP|75|49843|6424||
Ersfeld|RP|4|50700|7517||
Erxleben|ST|326|52750|11767||
Erzenhausen|RP|148|49500|7617||
Esch|RP|28|49900|6850||
Esch|RP|356|50367|6617||
Eschbach|BW|39|47891|7655||
Eschbach|RP|284|50214|7727||
Eschbach|RP|334|49174|8019||
Eschbronn|BW|297|48250|8467||
Esche|NI|111|52533|6967||
Eschenbach in der Oberpfalz|BY|233|49755|11833||
Eschenbergen|TH|110|51027|10759||
Eschenburg|HE|178|50808|8358||
Eschenlohe|BY|103|47600|11183||
Eschenrode|ST|44|52284|11115||
Eschfeld|RP|75|50117|6200||
Esgrus|SH|169|54717|9783||
Esperstedt|ST|300|51424|11679||
Esperstedt|TH|176|51347|11179||
Esselborn|RP|7|49715|8119||
Estedt|ST|5|52576|11360||
Estorf Estorf|NI|236|52588|9142||
Estorf Leeseringen|NI|236|52598|9153||
Etgersleben|ST|305|51979|11413||
Etgert|RP|28|49779|7021||
Etingen|ST|44|52394|11170||
Etschberg|RP|175|49517|7433||
Ettal|BY|103|47567|11100||
Etteldorf|RP|75|50033|6567||
Ettenhausen an der Suhl|TH|360|50883|10233||
Ettenstatt|BY|365|49078|11055||
Ettersburg|TH|364|51034|11280||
Ettinghausen|RP|369|50516|7872||
Etzelsrode|TH|237|51500|10617||
Etzin|BB|126|52518|12854||
Etzleben|TH|176|51267|11167||
Eulatal|SN|184|51100|12633||
Eulenberg|RP|4|50606|7476||
Eulenbis|RP|148|49500|7633||
Eulgem|RP|51|50233|7167||
Eulowitz|SN|23|51112|14457||
Euscheid|RP|75|50133|6300||
Eutingen im Gäu|BW|97|48483|8750||
Eutzsch|ST|373|51820|12637||
Eußerthal|RP|334|49250|7967||
Everingen|ST|44|52368|11096||
Everode|NI|137|51950|9917||
Eversmeer|NI|374|53560|7434||
Ewighausen|RP|369|50535|7828||
Exdorf|TH|307|50457|10542||
Extertal|NW|190|52067|9116||
Eßbach|TH|299|50583|11683||
Eßleben-Teutleben|TH|333|51142|11458||
Eßlingen|RP|75|49916|6527||
Eßweiler|RP|175|49558|7564||
Fahlhorst|BB|269|52306|13163||
Fahrbinde|MV|193|53445|11481||
Fahren|SH|167|54350|10333||
Fahrenwalde|MV|354|53440|14061||
Fahrland|BB|268|52469|13012||
Falkenberg|BB|249|52381|14235||
Falkenberg|BY|337|49858|12227||
Falkenberg|ST|326|52861|11813||
Falkenberg Dannenberg/Mark|BB|218|52774|13957||
Falkenberg Falkenberg/Mark|BB|218|52806|13957||
Falkenberg Kruge/Gersdorf|BB|218|52768|13891||
Falkenberg Kruge/Gersdorf, Gersdorf|BB|218|52771|13892||
Falkenberg Kruge/Gersdorf, Kruge|BB|218|52755|13878||
Falkenberg Kruge/Gersdorf, Neugersdorf|BB|218|52779|13904||
Falkenhagen|BB|218|52433|14317||
Falkenhagen|BB|270|53206|12203||
Falkenrehde|BB|126|52496|12923||
Falkenstein|RP|66|49600|7883||
Fallingbostel|NI|128|52850|9688||
Fargau-Pratjau|SH|167|54333|10417||
Farschweiler|RP|340|49717|6817||
Farsleben|ST|44|52278|11653||
Farven|NI|294|53433|9317||
Faulenrost|MV|209|53637|12787||
Fedderingen|SH|161|54283|9133||
Fehl-Ritzhausen|RP|369|50645|8003||
Fehrbellin Betzin|BB|261|52767|12767||
Fehrbellin Brunne|BB|261|52767|12733||
Fehrbellin Dechtow|BB|261|52750|12817||
Fehrbellin Deutschhof|BB|261|52700|12817||
Fehrbellin Hakenberg|BB|261|52783|12833||
Fehrbellin Karwesee|BB|261|52750|12783||
Fehrbellin Königshorst|BB|261|52717|12800||
Fehrbellin Langen|BB|261|52850|12800||
Fehrbellin Lentzke|BB|261|52800|12700||
Fehrbellin Linum|BB|261|52782|12781||
Fehrbellin Manker|BB|261|52850|12667||
Fehrbellin Protzen|BB|261|52850|12733||
Fehrbellin Tarmow|BB|261|52800|12800||
Fehrbellin Walchow|BB|261|52850|12767||
Fehrbellin Wall|BB|261|52817|12967||
Fehrbellin Wustrau-Altfriesack|BB|261|52850|12873||
Feichten an der Alz|BY|6|48083|12600||
Feilsdorf|RP|75|49983|6417||
Feldatal|HE|352|50650|9167||
Feldberg|BW|39|47865|8070||
Feldberger Seenlandschaft|MV|209|53339|13419||
Feldhorst|SH|172|53850|10433||
Feldkirchen|BY|328|48838|12528||
Felixsee|BB|321|51608|14521||
Fellen|BY|200|50150|9583||
Fensdorf|RP|4|50733|7767||
Fensterbach|BY|310|49400|12050||
Ferna|TH|73|51450|10300||
Fernwald|HE|107|50550|8783||
Ferschweiler|RP|75|49867|6400||
Feuerscheid|RP|75|50100|6450||
Feusdorf|RP|356|50350|6617||
Fichtenau|BW|314|49067|10217||
Fichtenhöhe|BB|218|52456|14447||
Fichtenhöhe Alt Mahlisch|BB|218|52464|14421||
Fichtenhöhe Carzig|BB|218|52458|14488||
Fichtenhöhe Niederjesar|BB|218|52445|14432||
Fiefbergen|SH|167|54383|10350||
Fienstedt|ST|300|51553|11787||
Fiersbach|RP|4|50700|7500||
Filsen|RP|284|50240|7585||
Filz|RP|51|50167|6983||
Fincken|MV|209|53355|12441||
Finkenbach-Gersweiler|RP|66|49683|7750||
Finkenthal|MV|292|53940|12781||
Finning|BY|180|48022|11011||
Finowfurt|BB|22|52858|13758||
Firrel|NI|183|53333|7667||
Fisch|RP|340|49617|6483||
Fischbach|RP|31|49733|7400||
Fischbach|RP|148|49450|7917||
Fischbach-Oberraden|RP|75|50000|6333||
Fischbach/Rhön|TH|360|50650|10150||
Fischbachtal|HE|58|49765|8785||
Fischbeck (Elbe)|ST|326|52533|12017||
Fischen im Allgäu|BY|243|47461|10272||
Fischingen|BW|194|47650|7600||
Fischwasser|BB|76|51596|13612||
Fitzbek|SH|171|54000|9767||
Fitzen|SH|163|53495|10647||
Flarchheim|TH|347|51133|10483||
Flecken Apenburg|ST|5|52717|11200||
Flecken Diesdorf|ST|5|52750|10883||
Fleetmark|ST|5|52794|11389||
Fleischwangen|BW|272|47883|9483||
Flemlingen|RP|334|49243|8095||
Fleringen|RP|75|50217|6500||
Flieth-Stegelitz|BB|343|53142|13833||
Fließem|RP|75|50024|6542||
Floh-Seligenthal|TH|307|50760|10487||
Fluorn-Winzeln|BW|297|48292|8492||
Flurstedt|TH|364|51059|11558||
Fluterschen|RP|4|50666|7627||
Flußbach|RP|28|50017|6933||
Flögeln|NI|54|53662|8805||
Flörsbachtal|HE|199|50121|9438||
Flörsheim-Dalsheim|RP|7|49676|8209||
Fockendorf|TH|3|51050|12467||
Fohren-Linden|RP|31|49583|7283||
Forheim|BY|65|48767|10450||
Forst|RP|4|50800|7683||
Forst (Eifel)|RP|51|50217|7250||
Forst (Hunsrück)|RP|282|50083|7317||
Forst an der Weinstraße|RP|16|49426|8191||
Forstern|BY|82|48183|11977||
Forstmehren|RP|4|50700|7533||
Frankelbach|RP|148|49533|7633||
Frankena|BB|76|51658|13593||
Frankenblick|TH|319|50388|11062||
Frankendorf|TH|364|50967|11450||
Frankeneck|RP|16|49376|8049||
Frankenfeld|NI|128|52768|9430||
Frankenhain|BB|76|51703|13415||
Frankenhain|TH|144|50757|10788||
Frankenhardt|BW|314|49083|9983||
Frankenroda|TH|360|51100|10283||
Frankweiler|RP|334|49228|8058||
Franzenheim|RP|340|49683|6683||
Frauenberg|RP|31|49667|7283||
Frauendorf|BB|247|51415|13770||
Frauendorf|BB|321|51701|14388||
Frauenhagen|BB|343|53077|14042||
Frauenneuharting|BY|72|48032|12056||
Frauensee|TH|360|50878|10142||
Fraßdorf|ST|11|51728|12113||
Freckleben|ST|305|51702|11546||
Fredeburg|SH|163|53667|10717||
Fredenbeck|NI|323|53524|9404||
Fredersdorf-Vogelsdorf|BB|218|52500|13733||
Fredesdorf|SH|170|53876|10197||
Freiamt|BW|78|48167|7917||
Freidorf|BB|56|52068|13696||
Freienhagen|BB|246|52826|13275||
Freienhagen|TH|73|51417|10050||
Freienorla|TH|298|50767|11550||
Freigericht|HE|199|50132|9135||
Freileben|BB|76|51783|13400||
Freilingen|RP|369|50559|7835||
Freimersheim|RP|7|49708|8089||
Freimersheim|RP|334|49270|8224||
Freirachdorf|RP|369|50583|7717||
Freist|ST|206|51604|11703||
Freistatt|NI|62|52623|8652||
Frellstedt|NI|132|52206|10915||
Frelsdorf|NI|54|53491|8899||
Fresdorf|BB|269|52270|13075||
Fresenburg|NI|79|52883|7300||
Fresendelf|SH|164|54394|9247||
Frestedt|SH|161|54033|9183||
Frettenheim|RP|7|49760|8245||
Fretterode|TH|73|51317|10000||
Friedeburg|ST|206|51621|11743||
Friedeburg Bentstreek|NI|374|53385|7833||
Friedeburg Etzel|NI|374|53466|7901||
Friedeburg Friedeburg|NI|374|53453|7833||
Friedeburg Hesel|NI|374|53466|7839||
Friedeburg Horsten|NI|374|53451|7938||
Friedeburg Marx|NI|374|53434|7856||
Friedeburg Reepsholt|NI|374|53491|7868||
Friedeburg Reepsholt, Abickhafe|NI|374|53491|7883||
Friedeburg Reepsholt, Dose|NI|374|53502|7890||
Friedeburg Reepsholt, Hoheesche|NI|374|53484|7870||
Friedeburg Reepsholt, Reepsholt|NI|374|53486|7829||
Friedeburg Wiesede|NI|374|53449|7768||
Friedeburg Wiesedermeer|NI|374|53480|7726||
Friedeburgerhütte|ST|206|51625|11687||
Friedelshausen|TH|307|50658|10237||
Friedensau|ST|147|52211|11985||
Friedensdorf|ST|300|51350|12065||
Friedersdorf|BB|56|52295|13789||
Friedersdorf|BB|76|51698|13573||
Friedersdorf|TH|144|50605|11036||
Friedland Chossewitz|BB|249|52100|14433||
Friedland Friedland|BB|249|52100|14267||
Friedland Groß Briesen|BB|249|52117|14383||
Friedland Groß Muckrow|BB|56|52075|14433||
Friedland Günthersdorf|BB|249|52083|14300||
Friedland Karras|BB|249|52083|14283||
Friedland Klein Muckrow|BB|249|52050|14433||
Friedland Kummerow|BB|249|52150|14233||
Friedland Leißnitz|BB|249|52117|14217||
Friedland Lindow|BB|249|52100|14300||
Friedland Niewisch|BB|249|52083|14233||
Friedland Pieskow|BB|249|52050|14233||
Friedland Reudnitz|BB|249|52133|14333||
Friedland Schadow|BB|249|52050|14267||
Friedland Weichensdorf|BB|249|52083|14350||
Friedland Zeust|BB|249|52133|14267||
Friedrich-Wilhelm-Lübke-Koog|SH|164|54867|8633||
Friedrichsaue|ST|305|51836|11332||
Friedrichsgabekoog|SH|161|54150|8950||
Friedrichsgraben|SH|168|54267|9417||
Friedrichsholm|SH|168|54302|9427||
Friedrichsruhe|MV|193|53528|11751||
Friedrichsthal|BB|246|52795|13280||
Friedrichsthal|BB|343|53158|14346||
Friedrichsthal|TH|237|51483|10583||
Friedrichswalde|BB|22|53029|13707||
Friedrichswerth|TH|110|50994|10545||
Friesdorf|ST|206|51589|11305||
Friesenheim|BW|255|48367|7883||
Friesenheim|RP|204|49836|8257||
Frohnhofen|RP|175|49454|7299||
Frohnsdorf|TH|3|50942|12579||
Fronhofen|RP|282|49983|7467||
Fröhnd|BW|194|47760|7886||
Frömmstedt|TH|333|51261|11040||
Fröttstädt|TH|110|50934|10573||
Frücht|RP|284|50317|7683||
Fuchshofen|RP|0|50428|6851||
Fuchstal|BY|180|47933|10817||
Fuhlendorf|MV|355|54360|12602||
Fuhlendorf|SH|170|53944|9887||
Fuhlenhagen|SH|163|53573|10528||
Fuldabrück|HE|150|51267|9483||
Furth|BY|181|48591|12021||
Föckelberg|RP|175|49533|7483||
Föhrden-Barl|SH|170|53928|9787||
Fürstenwalde/Spree|BB|249|52383|14058||
Fürstenwalde/Spree Fürstenwalde|BB|249|52364|14047||
Fürstenwalde/Spree Trebus|BB|249|52400|14050||
Gablenz|BB|321|51686|14509||
Gabsheim|RP|7|49828|8176||
Gackenbach|RP|369|50367|7867||
Gadegast|ST|373|51892|12894||
Gadsdorf|BB|336|52190|13325||
Gagel|ST|326|52846|11576||
Gager|MV|355|54310|13684||
Gahlenz|SN|217|50826|13211||
Gahro|BB|76|51738|13725||
Galenbeck|MV|209|53620|13706||
Galenberg|RP|0|50433|7200||
Gallin|MV|193|53494|10833||
Gallin-Kuppentin|MV|193|53508|12133||
Gallinchen|BB|53|51711|14354||
Gallmersgarten|BY|232|49450|10267||
Gallun|BB|56|52245|13561||
Galmsbüll|SH|164|54750|8750||
Gamlen|RP|51|50233|7200||
Gammelby|SH|168|54500|9800||
Gammelin|MV|193|53512|11243||
Gamstädt|TH|110|50949|10885||
Gandenitz|BB|343|53174|13441||
Gandesbergen|NI|236|52760|9226||
Ganzlin|MV|193|53383|12249||
Gappenach|RP|208|50273|7345||
Garlin|BB|270|53184|11679||
Garlipp|ST|326|52644|11614||
Garlitz|MV|193|53317|11008||
Gartow Falkenmoor|NI|196|53015|11437||
Gartow Gartow|NI|196|53025|11460||
Gartow Laasche|NI|196|53040|11414||
Gartow Nienwalde|NI|196|53005|11488||
Gartow Quarnstedt|NI|196|53026|11468||
Gartow Rondel|NI|196|53010|11390||
Gartow Rucksmoor|NI|196|53003|11442||
Garz|MV|354|53882|14169||
Garz|ST|326|52752|12200||
Garzau-Garzin|BB|218|52538|13967||
Garzau-Garzin Garzau|BB|218|52531|13951||
Garzau-Garzin Garzin|BB|218|52546|13982||
Gastrose-Kerkwitz|BB|321|51900|14650||
Gau-Heppenheim|RP|7|49742|8173||
Gau-Weinheim|RP|7|49846|8048||
Gauern|TH|112|50783|12200||
Gauersheim|RP|66|49660|8072||
Gaugrehweiler|RP|66|49700|7867||
Gaushorn|SH|161|54200|9233||
Gebenbach|BY|9|49538|11872||
Gebroth|RP|18|49883|7650||
Gebstedt|TH|364|51098|11496||
Geesow|BB|343|53254|14379||
Geestgottberg|ST|326|52954|11736||
Gefell|RP|356|50233|6917||
Gefell|TH|299|50440|11859||
Gehlberg|TH|331|50678|10791||
Gehlert|RP|369|50642|7829||
Gehlweiler|RP|282|49883|7467||
Gehofen|TH|176|51323|11320||
Gehrden|ST|11|52009|11957||
Gehrweiler|RP|66|49583|7767||
Geichlingen|RP|75|49950|6267||
Geilnau|RP|284|50350|7933||
Geiselberg|RP|335|49326|7697||
Geisenhain|TH|298|50833|11717||
Geisfeld|RP|340|49717|6950||
Geisig|RP|284|50254|7791||
Geislingen an der Steige Aufhausen|BW|114|48586|9766||
Geislingen an der Steige Türkheim|BW|114|48616|9843||
Gelchsheim|BY|380|49572|10020||
Gelenberg|RP|356|50300|6867||
Gellmersdorf|BB|343|52968|14071||
Geltorf|SH|169|54467|9617||
Gemmerich|RP|284|50228|7759||
Gemünd|RP|75|49983|6167||
Gemünden|RP|369|50559|8017||
Gemünden (Felda)|HE|352|50700|9050||
Gemünden (Wohra)|HE|357|50967|8967||
Gentha|ST|373|51850|12899||
Gentingen|RP|75|49900|6233||
Genzkow|MV|209|53627|13500||
Gerabronn|BW|314|49252|9922||
Gerach|RP|31|49750|7333||
Geratskirchen|BY|296|48339|12662||
Gerbach|RP|66|49667|7867||
Gerbershausen|TH|73|51333|9983||
Gerbitz|ST|305|51842|11826||
Gerdshagen|BB|270|53245|12198||
Gerhardsbrunn|RP|148|49350|7517||
Gering|RP|208|50283|7267||
Gerlebogk|ST|305|51706|11838||
Germaringen|BY|259|47923|10672||
Germendorf|BB|246|52750|13170||
Geroda|BY|17|50281|9896||
Geroda|TH|299|50767|11900||
Gerstenberg|TH|3|51031|12438||
Gerstengrund|TH|360|50700|10050||
Gerterode|TH|73|51383|10483||
Gertewitz|TH|299|50683|11650||
Geschendorf|SH|170|53921|10442||
Gesees|BY|24|49900|11533||
Getelo|NI|111|52467|6850||
Geußnitz|ST|42|51017|12183||
Gevenich|RP|51|50150|7083||
Gevensleben|NI|132|52077|10822||
Geversdorf|NI|54|53800|9083||
Gieckau|ST|42|51134|11884||
Gielde|NI|375|52036|10494||
Gieleroth|RP|4|50667|7683||
Gielert|RP|28|49775|7003||
Gierschnach|RP|208|50267|7350||
Giershausen|RP|4|50681|7546||
Gierstädt/Kleinfahner|TH|110|51042|10842||
Giesdorf|RP|75|50183|6450||
Giesenhausen|RP|369|50700|7717||
Giesensdorf|SH|163|53683|10700||
Gieseritz|ST|5|52774|11008||
Gieshof-Zelliner Loose|BB|218|52724|14317||
Gillenbeuren|RP|51|50155|7019||
Gillersdorf|TH|144|50617|11017||
Gilzem|RP|75|49867|6517||
Gimbweiler|RP|31|49583|7200||
Gimritz|ST|300|51566|11868||
Gindorf|RP|75|50017|6650||
Ginsweiler|RP|175|49650|7650||
Gipperath|RP|28|50033|6867||
Girkenroth|RP|369|50521|7972||
Gischow|MV|193|53437|12011||
Gladau|ST|147|52304|12091||
Gladbach|RP|28|49933|6767||
Gladigau|ST|326|52772|11570||
Glaisin|MV|193|53278|11367||
Glanbrücken|RP|175|49617|7533||
Glasau|SH|170|54050|10517||
Glasehausen|TH|73|51442|10152||
Glasewitz|MV|292|53821|12285||
Glashütte|MV|354|53584|14247||
Glasin|MV|239|53912|11737||
Glasow|MV|354|53379|14274||
Glauzig|ST|11|51654|11992||
Glebitzsch|ST|11|51596|12191||
Glees|RP|0|50433|7250||
Gleichen|NI|116|51467|10033||
Gleina|ST|42|51258|11720||
Gleiritsch|BY|310|49497|12315||
Gleisweiler|RP|334|49242|8069||
Gleiszellen-Gleishorbach|RP|334|49126|8006||
Gleißenberg|BY|47|49317|12733||
Glewitz|MV|355|54020|12925||
Glienick|BB|336|52252|13381||
Glienke|MV|209|53588|13431||
Glietz|BB|56|52009|14082||
Glinde|ST|305|52009|11851||
Globig-Bleddin|ST|373|51783|12767||
Glottertal|BW|39|48051|7963||
Glöwen|BB|270|52914|12086||
Glüsing|SH|161|54283|9217||
Gnadau|ST|305|51977|11780||
Gneus|TH|298|50817|11683||
Gneven|MV|193|53635|11568||
Gnevkow|MV|209|53790|13168||
Gnevsdorf|MV|193|53404|12215||
Gnewitz|MV|292|54079|12511||
Gnotzheim|BY|365|49060|10713||
Goddert|RP|369|50549|7747||
Godendorf|MV|209|53257|13154||
Godern|MV|193|53619|11543||
Gohrau|ST|373|51815|12488||
Gohrisch|SN|332|50904|14129||
Gokels|SH|168|54117|9467||
Golbitz|ST|305|51667|11808||
Golchen|MV|209|53792|13280||
Goldbach|TH|110|50992|10658||
Goldebek|SH|164|54683|9150||
Goldelund|SH|164|54683|9100||
Goldenstädt|MV|193|53468|11499||
Goldisthal|TH|319|50517|11000||
Goldschau|ST|42|51062|11897||
Gollenberg|BB|126|52745|12400||
Gollenberg|RP|31|49667|7167||
Gollensdorf|ST|326|52958|11551||
Gollhofen|BY|232|49581|10125||
Gollin|BB|343|53049|13603||
Gollwitz|BB|37|52420|12645||
Golm|BB|268|52406|12967||
Golmsdorf|TH|298|50967|11667||
Goltoft|SH|169|54550|9717||
Golzen|ST|42|51221|11639||
Golzow|BB|218|52574|14493||
Gompertshausen|TH|136|50298|10625||
Gonbach|RP|66|49550|7900||
Gondenbrett|RP|75|50233|6417||
Gondorf|RP|75|49967|6617||
Gonna|ST|206|51509|11324||
Goosefeld|SH|168|54433|9817||
Gorden|BB|76|51533|13627||
Gorenzen|ST|206|51568|11352||
Gorleben|NI|196|53048|11357||
Gorleben Gorleben|NI|196|53047|11355||
Gorleben Meetschow|NI|196|53048|11388||
Gorlosen|MV|193|53187|11461||
Gornhausen|RP|28|49867|7050||
Gorsleben|TH|176|51275|11184||
Gorxheimertal|HE|26|49532|8730||
Gosen|BB|249|52400|13717||
Gosen Neu Zittau|BB|249|52367|13750||
Goslar Goslar|NI|109|51910|10454||
Goslar Hahndorf|NI|109|51955|10435||
Goslar Hahnenklee-Bockswiese|NI|109|51858|10340||
Goslar Jerstedt|NI|109|51958|10390||
Goslar Oker|NI|109|51907|10485||
Gossa|ST|11|51670|12444||
Gossel|TH|144|50800|10850||
Gottesgabe|MV|239|53631|11249||
Gotthun|MV|209|53416|12591||
Goyatz|BB|56|52019|14176||
Goßmar|BB|76|51690|13683||
Graach|RP|28|49934|7063||
Grabau|SH|163|53514|10520||
Grabau|SH|172|53800|10283||
Graben bei Neukirchen am Teisenberg|BY|25|47844|12734||
Grabko|BB|321|51910|14576||
Grabow|ST|147|52249|11962||
Grafenberg|BW|280|48565|9302||
Grafenhausen|BW|358|47775|8257||
Grafling|BY|59|48895|12975||
Grafschaft|RP|0|50583|7067||
Graitschen bei Bürgel|TH|298|50950|11717||
Grambek|SH|163|53574|10681||
Grambin|MV|354|53755|14016||
Grambow|MV|239|53622|11275||
Grambow|MV|354|53414|14335||
Grammendorf|MV|355|54036|12874||
Grammentin|MV|209|53757|12898||
Grammow|MV|292|54047|12630||
Grana|ST|42|51054|12105||
Grande|SH|172|53583|10383||
Gransdorf|RP|75|50017|6683||
Gransebieth|MV|355|54065|12883||
Granzin|MV|193|53503|11943||
Granzow|BB|270|52959|12250||
Grapzow|MV|209|53713|13291||
Grasellenbach|HE|26|49630|8882||
Grassau|ST|326|52671|11684||
Grauel|SH|168|54067|9667||
Grauingen|ST|44|52376|11214||
Graustein|BB|321|51573|14473||
Grebbin|MV|193|53515|11863||
Grebs|MV|193|53241|11319||
Greifenhagen|ST|206|51627|11419||
Greiffenberg|BB|343|53087|13955||
Greimerath|RP|28|50033|6900||
Greimersburg|RP|51|50183|7133||
Gremersdorf-Buchholz|MV|355|54150|12885||
Grenderich|RP|51|50067|7233||
Gresse|MV|193|53429|10746||
Grethem|NI|128|52727|9572||
Greven|MV|193|53477|10799||
Grevenkop|SH|171|53843|9534||
Grevenkrug|SH|168|54217|10017||
Gribbohm|SH|171|54028|9347||
Gribow|MV|354|53948|13489||
Griebelschied|RP|31|49800|7400||
Grieben|MV|239|53842|11047||
Grieben|ST|326|52437|11961||
Griebo|ST|373|51881|12509||
Griefstedt|TH|333|51230|11129||
Griesen|ST|373|51833|12418||
Griesingen|BW|2|48267|9783||
Grießen|BB|321|51849|14592||
Grillenberg|ST|206|51533|11311||
Grimburg|RP|340|49617|6883||
Grimme|ST|11|52035|12289||
Grimmelshausen|TH|136|50483|10633||
Grinau|SH|163|53783|10550||
Grischow|MV|209|53696|13339||
Grobengereuth|TH|299|50669|11669||
Grobleben|ST|326|52524|11895||
Grockstädt|ST|300|51328|11580||
Grothusenkoog|SH|164|54301|8759||
Grove|SH|163|53533|10483||
Groven|SH|161|54300|8983||
Groß Behnitz|BB|126|52580|12733||
Groß Berßen|NI|79|52772|7494||
Groß Beuchow|BB|247|51850|13903||
Groß Boden|SH|163|53750|10450||
Groß Breese|BB|270|53005|11823||
Groß Buchwald|SH|168|54167|10083||
Groß Daberkow|MV|209|53502|13651||
Groß Disnack|SH|163|53750|10683||
Groß Dratow|MV|209|53513|12840||
Groß Döbbern|BB|321|51652|14330||
Groß Dölln|BB|343|52993|13526||
Groß Ernsthof|MV|354|54080|13742||
Groß Flotow|MV|209|53553|12991||
Groß Gaglow|BB|53|51714|14325||
Groß Garz|ST|326|52933|11611||
Groß Germersleben|ST|44|52004|11364||
Groß Gievitz|MV|209|53581|12782||
Groß Glienicke|BB|268|52468|13108||
Groß Godems|MV|193|53364|11797||
Groß Görnow|MV|193|53749|11819||
Groß Kelle|MV|209|53405|12545||
Groß Kienitz|BB|336|52325|13463||
Groß Kordshagen|MV|355|54332|12843||
Groß Krams|MV|193|53334|11268||
Groß Krankow|MV|239|53815|11336||
Groß Labenz|MV|239|53780|11777||
Groß Leine|BB|56|51997|14064||
Groß Leuthen|BB|56|52038|14037||
Groß Lindow Schlaubehammer|BB|249|52250|14483||
Groß Lindow Weißenspring|BB|249|52233|14517||
Groß Luckow|MV|354|53536|13832||
Groß Luja|BB|321|51598|14447||
Groß Machnow|BB|336|52267|13467||
Groß Meckelsen|NI|294|53283|9450||
Groß Mohrdorf|MV|355|54388|12948||
Groß Molzahn|MV|239|53734|10873||
Groß Naundorf|ST|373|51694|12997||
Groß Neuendorf|BB|218|52700|14408||
Groß Niendorf|MV|193|53591|11853||
Groß Niendorf|SH|170|53846|10243||
Groß Nordende|SH|166|53700|9650||
Groß Offenseth-Aspern|SH|166|53817|9733||
Groß Oßnig|BB|321|51678|14359||
Groß Pampau|SH|163|53522|10562||
Groß Pinnow|BB|343|53184|14276||
Groß Plasten|MV|209|53546|12851||
Groß Polzin|MV|354|53894|13593||
Groß Roge|MV|292|53778|12505||
Groß Rönnau|SH|170|53967|10317||
Groß Rünz|MV|239|53765|10976||
Groß Sarau|SH|163|53767|10733||
Groß Schacksdorf-Simmersdorf|BB|321|51700|14625||
Groß Schenkenberg|SH|163|53800|10567||
Groß Schierstedt|ST|305|51750|11517||
Groß Schulzendorf|BB|336|52273|13351||
Groß Schwechten|ST|326|52683|11800||
Groß Schwiesow|MV|292|53846|12096||
Groß Schönebeck (Schorfheide)|BB|22|52900|13517||
Groß Siemz|MV|239|53816|10928||
Groß Stieten|MV|239|53813|11450||
Groß Teetzleben|MV|209|53645|13228||
Groß Vielen|MV|209|53482|13035||
Groß Vollstedt|SH|168|54233|9867||
Groß Walmstorf|MV|239|53902|11263||
Groß Welle|BB|270|53012|12084||
Groß Woltersdorf|BB|270|53082|12151||
Groß Wüstenfelde|MV|292|53874|12552||
Groß-Klessow|BB|247|51833|13950||
Groß-Mehßow|BB|247|51733|13817||
Großbadegast|ST|11|51731|12027||
Großbarkau|SH|167|54233|10167||
Großbockedra|TH|298|50850|11650||
Großbrembach|TH|333|51117|11317||
Großbundenbach|RP|335|49300|7417||
Großderschau|BB|126|52791|12368||
Großefehn|NI|15|53403|7607||
Großefehn Akelsbarg|NI|15|53447|7599||
Großefehn Aurich-Oldendorf|NI|15|53416|7600||
Großefehn Bagband|NI|15|53378|7604||
Großefehn Felde|NI|15|53437|7599||
Großefehn Fiebing|NI|15|53350|7679||
Großefehn Holtrop|NI|15|53432|7564||
Großefehn Mittegroßefehn|NI|15|53392|7565||
Großefehn Ostgroßefehn|NI|15|53401|7602||
Großefehn Spetzerfehn|NI|15|53387|7618||
Großefehn Strackholt|NI|15|53367|7638||
Großefehn Timmel|NI|15|53366|7521||
Großefehn Ulbargen|NI|15|53375|7582||
Großefehn Westgroßefehn|NI|15|53384|7527||
Großefehn Wrisse|NI|15|53427|7588||
Großenrade|SH|161|54021|9222||
Großensee|TH|360|50933|9967||
Großenwörden|NI|323|53683|9267||
Großeutersdorf|TH|298|50783|11567||
Großfahner|TH|110|51056|10828||
Großfischlingen|RP|334|49269|8176||
Großgörschen|ST|42|51217|12184||
Großharrie|SH|167|54117|10050||
Großheide|NI|15|53587|7340||
Großheide Arle|NI|15|53608|7394||
Großheide Berumerfehn|NI|15|53561|7346||
Großheide Großheide|NI|15|53591|7345||
Großheide Menstede-Coldinne|NI|15|53596|7376||
Großheide Menstede-Coldinne, Coldinne|NI|15|53589|7370||
Großheide Menstede-Coldinne, Menstede|NI|15|53602|7381||
Großheide Westerende|NI|15|53611|7356||
Großheringen|TH|364|51103|11669||
Großkampenberg|RP|75|50150|6200||
Großkochberg|TH|301|50775|11356||
Großkrausnik|BB|76|51732|13627||
Großlangenfeld|RP|75|50217|6250||
Großleinungen|ST|206|51493|11203||
Großlohra|TH|237|51417|10650||
Großlöbichau|TH|298|50928|11680||
Großmehring|BY|74|48767|11533||
Großmölsen|TH|333|51033|11133||
Großmühlingen|ST|305|51950|11700||
Großneuhausen|TH|333|51161|11286||
Großobringen|TH|364|51033|11333||
Großpaschleben|ST|11|51761|11933||
Großpürschütz|TH|298|50817|11600||
Großröda|TH|3|50996|12319||
Großschwabhausen|TH|364|50933|11483||
Großseifen|RP|369|50633|7967||
Großsteinhausen|RP|335|49183|7450||
Großtreben-Zwethau|SN|238|51604|13019||
Großvargula|TH|347|51117|10783||
Großwudicke|BB|126|52593|12233||
Großziethen|BB|56|52396|13447||
Großzöberitz|ST|11|51619|12179||
Grub am Forst|BY|50|50230|11020||
Gruhno|BB|76|51568|13518||
Grumbach|RP|175|49650|7567||
Grundhof|SH|169|54771|9653||
Grundsheim|BW|2|48167|9667||
Grunewald|BB|343|53024|13481||
Grunow-Dammendorf|BB|249|52150|14408||
Grunow-Dammendorf Grunow|BB|249|52150|14400||
Gräben|BB|269|52233|12433||
Gräbendorf|BB|56|52240|13709||
Gräfendhron|RP|28|49800|7000||
Gräfenthal|TH|301|50525|11307||
Gräningen|BB|126|52579|12472||
Gröben|ST|42|51124|12042||
Gröbern|ST|11|51689|12451||
Gröbitz|BB|76|51658|13714||
Gröbitz|ST|42|51135|11924||
Gröde|SH|164|54633|8717||
Grödersby|SH|169|54633|9917||
Gröditsch|BB|56|52052|14000||
Gröditz|SN|210|51396|13401||
Grömbach|BW|97|48573|8545||
Gröna|ST|305|51765|11697||
Gröst|ST|300|51260|11849||
Grötsch|BB|321|51793|14510||
Größnitz|ST|42|51188|11715||
Gründau|HE|199|50206|9139||
Grünebach|RP|4|50783|7900||
Grünefeld|BB|126|52676|12965||
Grünewald|BB|247|51400|14000||
Grünheide (Mark)|BB|249|52411|13889||
Grünheide (Mark) Grünheide|BB|249|52417|13817||
Grünheide (Mark) Hangelsberg|BB|249|52383|13933||
Grünheide (Mark) Kagel|BB|249|52467|13917||
Grünheide (Mark) Kienbaum|BB|249|52450|13950||
Grünheide (Mark) Mönchwinkel|BB|249|52383|13883||
Grünheide (Mark) Spreeau|BB|249|52367|13833||
Grünow|BB|343|53317|13950||
Grünow|MV|209|53344|13310||
Grüssow|MV|209|53443|12425||
Guckheim|RP|369|50533|7950||
Gudendorf|SH|161|54024|9108||
Guggenhausen|BW|272|47900|9450||
Guhrow|BB|321|51812|14229||
Guldental|RP|18|49889|7847||
Gumbsheim|RP|7|49817|7983||
Gumperda|TH|298|50810|11524||
Gunderath|RP|356|50255|6978||
Gundersweiler|RP|66|49600|7783||
Gundheim|RP|7|49676|8238||
Gunningen|BW|341|48050|8700||
Gusborn|NI|196|53074|11201||
Gusborn Groß Gusborn|NI|196|53079|11216||
Gusborn Klein Gusborn|NI|196|53083|11195||
Gusborn Quickborn|NI|196|53106|11196||
Gusborn Siemen|NI|196|53054|11222||
Gusborn Zadrau|NI|196|53050|11177||
Gusow-Platkow|BB|218|52578|14340||
Gusow-Platkow Gusow|BB|218|52572|14356||
Gusow-Platkow Platkow|BB|218|52584|14324||
Gussow|BB|56|52256|13732||
Gustow|MV|355|54303|13213||
Guteborn|BB|247|51417|13933||
Gutenacker|RP|284|50320|7922||
Gutendorf|TH|364|50920|11210||
Guteneck|BY|310|49450|12283||
Gutenswegen|ST|44|52230|11492||
Guthmannshausen|TH|333|51133|11367||
Gutow|MV|292|53760|12135||
Guttenberg|BY|174|50155|11565||
Gutweiler|RP|340|49717|6733||
Gädebehn|MV|193|53612|11608||
Gädheim|BY|127|50033|10350||
Gägelow|MV|239|53900|11380||
Gäufelden|BW|43|48550|8817||
Göbitz|ST|42|51086|12184||
Göcklingen|RP|334|49162|8041||
Gödenroth|RP|282|50083|7483||
Gödenstorf|NI|124|53228|10124||
Gödnitz|ST|11|51996|11921||
Göhl|SH|165|54283|10950||
Göhlen|MV|193|53306|11367||
Göhrde|NI|196|53131|10956||
Göhrde Bredenbock|NI|196|53136|10952||
Göhrde Dübbekold|NI|196|53146|10886||
Göhrde Govelin|NI|196|53148|10934||
Göhrde Göhrde|NI|196|53140|10879||
Göhrde Kollase|NI|196|53114|10899||
Göhrde Mailage|NI|196|53122|10911||
Göhrde Metzingen|NI|196|53130|10957||
Göhrde Nadlitz|NI|196|53146|10868||
Göhrde Plumbohm|NI|196|53113|10951||
Göhrde Sarenseck|NI|196|53126|11014||
Göhrde Schmardau|NI|196|53112|10968||
Göhrde Schmessau|NI|196|53122|10942||
Göhrde Schnadlitz|NI|196|53128|10905||
Göhrde Tollendorf|NI|196|53142|10964||
Göhrde Wedderin|NI|196|53098|10948||
Göhrde Zienitz|NI|196|53108|10885||
Göhren|MV|193|53535|11611||
Göhren|MV|355|54333|13733||
Göhren|TH|3|50967|12367||
Göhren-Döhlen|TH|112|50716|12016||
Göhren-Lebbin|MV|209|53479|12511||
Göldenitz|SH|163|53717|10633||
Gölenkamp|NI|111|52517|6917||
Göllingen|TH|176|51344|11014||
Göllnitz|BB|76|51640|13858||
Göllnitz|TH|3|50950|12317||
Gönnebek|SH|170|54049|10197||
Gönnersdorf|RP|0|50483|7267||
Gönnersdorf|RP|356|50333|6600||
Göpfersdorf|TH|3|50913|12596||
Görgeshausen|RP|369|50417|7950||
Görike|BB|270|52944|12201||
Göritz|BB|343|53406|13916||
Görkwitz|TH|299|50583|11783||
Görlsdorf|BB|56|51818|13755||
Görlsdorf|BB|343|53053|13942||
Görschen|ST|42|51112|11902||
Göschitz|TH|299|50633|11867||
Gösen|TH|298|51000|11883||
Gösenroth|RP|31|49883|7333||
Gössitz|TH|299|50622|11586||
Göttin|SH|163|53533|10700||
Göttnitz|ST|11|51637|12063||
Götz|BB|269|52420|12719||
Gößlow|MV|193|53338|11143||
Gübs|ST|147|52111|11738||
Güby|SH|168|54483|9667||
Gülitz-Reetz|BB|270|53189|11928||
Güllesheim|RP|4|50598|7529||
Gültz|MV|209|53750|13187||
Gülzow|MV|209|53694|12852||
Gülzow|MV|292|53820|12068||
Günserode|TH|176|51308|11049||
Günstedt|TH|333|51222|11080||
Günterberg|BB|343|53097|13964||
Güntersberge|ST|125|51645|10981||
Günthersleben|TH|110|50903|10765||
Güssefeld|ST|5|52719|11373||
Güterglück|ST|11|51988|11991||
Gützkow|MV|354|53939|13409||
Haag|BY|24|49870|11561||
Haale|SH|168|54183|9550||
Haasow|BB|321|51743|14421||
Habichtswald|HE|150|51328|9339||
Habighorst|NI|46|52709|10227||
Habscheid|RP|75|50183|6267||
Haby|SH|168|54400|9817||
Hachelbich|TH|176|51344|10965||
Hackpfüffel|ST|206|51420|11203||
Hademstorf|NI|128|52714|9631||
Hadenfeld|SH|171|54034|9456||
Hagelberg|BB|269|52139|12520||
Hagen|SH|170|53946|9827||
Hagenburg Altenhagen|NI|306|52438|9343||
Hagenburg Hagenburg|NI|306|52429|9315||
Hagermarsch|NI|15|53650|7300||
Hahausen|NI|109|51950|10217||
Hahn|RP|282|49967|7267||
Hahn am See|RP|369|50533|7883||
Hahn bei Marienberg|RP|369|50633|7941||
Hahnenbach|RP|18|49810|7420||
Hahnweiler|RP|31|49567|7217||
Haibach|BY|328|49024|12716||
Haida|BB|76|51479|13468||
Haidemühl|BB|321|51552|14222||
Haiden bei Gars Bahnhof|BY|221|48150|12283||
Hain|TH|112|50708|12083||
Hainau|RP|284|50223|7782||
Hainburg|HE|250|50083|8933||
Hainfeld|RP|334|49258|8101||
Hainichen|TH|298|51000|11617||
Hainrode|ST|206|51502|11169||
Hainrode|TH|237|51413|10698||
Hainspitz|TH|298|50961|11838||
Hakeborn|ST|305|51918|11365||
Hakenstedt|ST|44|52181|11263||
Halbs|RP|369|50591|7965||
Haldensleben|ST|44|52301|11430||
Halenbeck-Rohlsdorf|BB|270|53233|12280||
Hallabruck|BY|338|47867|12700||
Halle|NI|111|52450|6917||
Halle|ST|120|51480|11968||
Hallgarten|RP|18|49759|7789||
Hallschlag|RP|356|50354|6438||
Hallungen|TH|360|51133|10333||
Halsbach|BY|6|48133|12683||
Halsbach, Kreis Altötting|BY|6|48133|12683||
Halsdorf|RP|75|49933|6367||
Halvesbostel|NI|124|53355|9598||
Hambach|RP|284|50400|7983||
Hambuch|RP|51|50225|7182||
Hamburg|SH|172|53531|10121||
Hamburg Allermöhe|HH|121|53484|10125||
Hamburg Allermöhe|SH|172|53484|10125||
Hamburg Alsterdorf|HH|121|53611|10013||
Hamburg Altengamme|HH|121|53431|10268||
Hamburg Altengamme|SH|163|53431|10268||
Hamburg Altenwerder|HH|121|53505|9921||
Hamburg Altona-Altstadt|HH|121|53550|9935||
Hamburg Altona-Nord|HH|121|53561|9945||
Hamburg Bahrenfeld|HH|121|53570|9909||
Hamburg Barmbek-Nord|HH|121|53596|10051||
Hamburg Barmbek-Süd|HH|121|53580|10044||
Hamburg Bergedorf|HH|121|53486|10227||
Hamburg Bergedorf|SH|163|53486|10227||
Hamburg Bergstedt|HH|121|53667|10131||
Hamburg Billbrook|HH|121|53528|10093||
Hamburg Billbrook|SH|172|53528|10093||
Hamburg Billstedt|HH|121|53541|10124||
Hamburg Billstedt|SH|172|53541|10124||
Hamburg Billwerder|HH|121|53507|10126||
Hamburg Billwerder|SH|172|53507|10126||
Hamburg Blankenese|HH|121|53558|9803||
Hamburg Borgfelde|HH|121|53555|10033||
Hamburg Bramfeld|HH|121|53612|10089||
Hamburg Cranz|HH|121|53536|9780||
Hamburg Curslack|HH|121|53453|10235||
Hamburg Curslack|SH|163|53453|10235||
Hamburg Dulsberg|HH|121|53582|10062||
Hamburg Duvenstedt|HH|121|53707|10094||
Hamburg Eidelstedt|HH|121|53605|9916||
Hamburg Eilbek|HH|121|53566|10048||
Hamburg Eimsbüttel|HH|121|53572|9950||
Hamburg Eißendorf|HH|121|53451|9935||
Hamburg Eppendorf|HH|121|53589|9981||
Hamburg Farmsen-Berne|HH|121|53608|10127||
Hamburg Farmsen-Berne|SH|172|53608|10127||
Hamburg Finkenwerder|HH|121|53530|9869||
Hamburg Francop|HH|121|53508|9854||
Hamburg Fuhlsbüttel|HH|121|53629|10016||
Hamburg Groß Borstel|HH|121|53609|9987||
Hamburg Groß Flottbek|HH|121|53566|9879||
Hamburg Gut Moor|HH|121|53451|10019||
Hamburg Hamburg-Altstadt|HH|121|53545|9995||
Hamburg Hamm-Mitte|HH|121|53553|10051||
Hamburg Hamm-Nord|HH|121|53560|10051||
Hamburg Hamm-Süd|HH|121|53549|10051||
Hamburg Hammerbrook|HH|121|53547|10031||
Hamburg Harburg|HH|121|53459|9981||
Hamburg Harvestehude|HH|121|53576|9987||
Hamburg Hausbruch|HH|121|53470|9893||
Hamburg Heimfeld|HH|121|53465|9959||
Hamburg Hoheluft-Ost|HH|121|53583|9981||
Hamburg Hoheluft-West|HH|121|53581|9968||
Hamburg Hohenfelde|HH|121|53563|10026||
Hamburg Horn|HH|121|53554|10103||
Hamburg Horn|SH|172|53554|10103||
Hamburg Hummelsbüttel|HH|121|53654|10049||
Hamburg Iserbrook|HH|121|53578|9828||
Hamburg Jenfeld|HH|121|53577|10128||
Hamburg Kirchwerder|HH|121|53440|10172||
Hamburg Kleiner Grasbrook|HH|121|53530|9988||
Hamburg Klostertor|HH|121|53544|10013||
Hamburg Langenbek|HH|121|53433|9991||
Hamburg Langenhorn|HH|121|53663|10008||
Hamburg Lemsahl-Mellingstedt|HH|121|53681|10087||
Hamburg Lohbrügge|HH|121|53509|10198||
Hamburg Lohbrügge|SH|172|53509|10198||
Hamburg Lokstedt|HH|121|53603|9956||
Hamburg Lurup|HH|121|53594|9874||
Hamburg Marienthal|HH|121|53559|10086||
Hamburg Marmstorf|HH|121|53434|9959||
Hamburg Moorburg|HH|121|53488|9930||
Hamburg Moorfleet|SH|172|53509|10083||
Hamburg Neuenfelde|HH|121|53522|9800||
Hamburg Neuengamme|HH|121|53446|10221||
Hamburg Neuengamme|SH|163|53446|10221||
Hamburg Neugraben-Fischbek|HH|121|53477|9846||
Hamburg Neuland|HH|121|53467|10030||
Hamburg Neustadt|HH|121|53550|9979||
Hamburg Neuwerk|HH|121|53917|8500||
Hamburg Niendorf|HH|121|53619|9961||
Hamburg Nienstedten|HH|121|53550|9863||
Hamburg Ochsenwerder|HH|121|53472|10094||
Hamburg Ohlsdorf|HH|121|53622|10041||
Hamburg Osdorf|HH|121|53574|9852||
Hamburg Othmarschen|HH|121|53555|9888||
Hamburg Ottensen|HH|121|53555|9918||
Hamburg Poppenbüttel|HH|121|53656|10074||
Hamburg Rahlstedt|HH|121|53608|10169||
Hamburg Rahlstedt|SH|172|53607|10161||
Hamburg Reitbrook|HH|121|53468|10144||
Hamburg Rissen|HH|121|53585|9756||
Hamburg Rothenburgsort|HH|121|53536|10037||
Hamburg Rotherbaum|HH|121|53569|9985||
Hamburg Rönneburg|HH|121|53432|10009||
Hamburg Sankt Georg|HH|121|53556|10014||
Hamburg Sankt Pauli|HH|121|53551|9970||
Hamburg Sasel|HH|121|53652|10117||
Hamburg Schnelsen|HH|121|53636|9931||
Hamburg Sinstorf|HH|121|53421|9988||
Hamburg Spadenland|HH|121|53481|10066||
Hamburg Steilshoop|HH|121|53616|10057||
Hamburg Steinwerder|HH|121|53539|9961||
Hamburg Stellingen|HH|121|53591|9940||
Hamburg Sülldorf|HH|121|53586|9799||
Hamburg Tatenberg|HH|121|53494|10080||
Hamburg Tonndorf|HH|121|53587|10118||
Hamburg Uhlenhorst|HH|121|53571|10019||
Hamburg Veddel|HH|121|53528|10022||
Hamburg Volksdorf|HH|121|53650|10184||
Hamburg Waltershof|HH|121|53529|9921||
Hamburg Wandsbek|HH|121|53579|10086||
Hamburg Wellingsbüttel|HH|121|53643|10090||
Hamburg Wilhelmsburg|HH|121|53498|10019||
Hamburg Wilstorf|HH|121|53444|9984||
Hamburg Winterhude|HH|121|53595|10012||
Hamburg Wohldorf-Ohlstedt|HH|121|53702|10131||
Hamersen|NI|294|53256|9480||
Hamfelde in Holstein|SH|172|53604|10451||
Hamfelde in Lauenburg|SH|163|53597|10448||
Hamm|RP|7|49732|8433||
Hamm|RP|75|50017|6417||
Hamma|TH|237|51429|10893||
Hammelspring|BB|343|53071|13432||
Hammer|BB|246|52880|13440||
Hammer|MV|354|53601|13980||
Hammerstedt|TH|364|50954|11454||
Hammerstein|RP|235|50483|7350||
Hamwarde|SH|163|53450|10417||
Hamweddel|SH|168|54183|9617||
Hanau|HE|199|50128|8917||
Handrup|NI|79|52565|7577||
Hangen-Weisheim|RP|7|49710|8184||
Hanroth|RP|235|50583|7650||
Hanshagen|MV|239|53806|11148||
Hanshagen|MV|354|54045|13543||
Hanstedt I|NI|344|53050|10367||
Hanstorf|MV|292|54042|11947||
Hanum|ST|5|52686|10856||
Harbach|RP|4|50850|7833||
Harbarnsen|NI|137|51983|9967||
Hardebek|SH|170|53988|9868||
Hardert|RP|235|50517|7517||
Hardisleben|TH|333|51154|11424||
Hardt|RP|369|50633|7917||
Hardthausen am Kocher|BW|131|49259|9389||
Hargarten|RP|75|50100|6400||
Harkensee|MV|239|53958|10975||
Harkerode|ST|206|51685|11403||
Harmsdorf|SH|163|53700|10717||
Harmsdorf|SH|165|54240|10833||
Harmstorf|NI|124|53350|9983||
Harra|TH|299|50417|11683||
Harschbach|RP|235|50583|7600||
Harscheid|RP|0|50460|6892||
Harspelt|RP|75|50133|6167||
Hartenfels|RP|369|50574|7787||
Hartenstein Hartenstein|SN|383|50660|12673||
Hartenstein Thierfeld|SN|383|50674|12690||
Hartenstein Zschocken|SN|383|50671|12651||
Harth-Pöllnitz|TH|112|50770|11981||
Harth-Pöllnitz Birkhausen|TH|112|50781|11918||
Harth-Pöllnitz Birkigt|TH|112|50750|11969||
Harth-Pöllnitz Burkersdorf|TH|112|50787|12014||
Harth-Pöllnitz Forstwolfersdorf|TH|112|50738|11972||
Harth-Pöllnitz Frießnitz|TH|112|50782|11994||
Harth-Pöllnitz Grochwitz|TH|112|50772|12005||
Harth-Pöllnitz Großebersdorf|TH|112|50786|11959||
Harth-Pöllnitz Köckritz|TH|112|50790|12046||
Harth-Pöllnitz Köfeln|TH|112|50790|12036||
Harth-Pöllnitz Neundorf|TH|112|50769|11981||
Harth-Pöllnitz Niederpöllnitz|TH|112|50760|11961||
Harth-Pöllnitz Nonnendorf|TH|112|50796|12018||
Harth-Pöllnitz Rohna|TH|112|50753|11985||
Harth-Pöllnitz Struth|TH|112|50778|11956||
Harth-Pöllnitz Uhlersdorf|TH|112|50739|11942||
Harth-Pöllnitz Wetzdorf|TH|112|50750|11940||
Hartmannsdorf|TH|112|50900|12000||
Hartmannsdorf|TH|298|50961|11976||
Hartmannsdorf bei Kirchberg|SN|383|50583|12550||
Hartmannsdorf-Reichenau|SN|332|50817|13575||
Harxheim-Zellertal|RP|66|49643|8134||
Harzungen|TH|237|51550|10800||
Hasborn|RP|28|50050|6917||
Haschbach am Remigiusberg|RP|175|49533|7433||
Haselbach|BY|328|49004|12692||
Haselbach|TH|3|51067|12433||
Haselbachtal|SN|23|51236|14026||
Haselund|SH|164|54600|9183||
Hasenkrug|SH|170|53983|9850||
Hasenmoor|SH|170|53900|9983||
Haserich|RP|51|50033|7333||
Haslach im Kinzigtal|BW|255|48278|8089||
Hassel|ST|326|52640|11926||
Hassel (Weser)|NI|236|52802|9206||
Hasselbach|RP|4|50717|7517||
Hasselbach|RP|282|50033|7450||
Hasselberg|SH|169|54717|9983||
Hasselroth|HE|199|50167|9100||
Hattgenstein|RP|31|49700|7150||
Hattstedtermarsch|SH|164|54550|9000||
Hatzenport|RP|208|50233|7417||
Hauneck|HE|135|50817|9733||
Haunetal|HE|135|50767|9667||
Hauroth|RP|51|50250|7100||
Hausbay|RP|282|50107|7559||
Hausen|BY|290|50506|10127||
Hausen|RP|31|49867|7367||
Hausen|TH|73|51383|10367||
Hausen am Bussen|BW|2|48212|9625||
Hausen am Tann|BW|381|48198|8836||
Hausen bei Würzburg|BY|380|49933|10017||
Hausen ob Verena|BW|341|48054|8725||
Hausneindorf|ST|125|51840|11272||
Haussömmern|TH|347|51183|10817||
Hausten|RP|208|50400|7117||
Hausweiler|RP|175|49650|7567||
Hauteroda|TH|176|51267|11283||
Havekost|SH|163|53550|10467||
Havelaue|BB|126|52717|12257||
Havelsee|BB|269|52493|12467||
Havetoft|SH|169|54650|9517||
Havetoftloit|SH|169|54662|9559||
Hayn|ST|206|51570|11080||
Haynrode|TH|73|51445|10445||
Haynsburg|ST|42|51018|12066||
Haßmoor|SH|168|54300|9817||
Heckelberg-Brunow|BB|218|52735|13858||
Heckelberg-Brunow Brunow|BB|218|52730|13874||
Heckelberg-Brunow Heckelberg|BB|218|52740|13841||
Hecken|RP|282|49917|7400||
Heckenbach|RP|0|50467|7050||
Heckenmünster|RP|28|49900|6783||
Heckhuscheid|RP|75|50179|6223||
Hecklingen bei Staßfurt|ST|305|51850|11533||
Heddert|RP|340|49650|6750||
Heddesbach|BW|285|49480|8828||
Hedeper|NI|375|52067|10683||
Hedwigenkoog|SH|161|54183|8850||
Heede|SH|166|53783|9800||
Heemsen Anderten|NI|236|52740|9321||
Heemsen Gadesbünden|NI|236|52713|9273||
Heemsen Heemsen|NI|236|52743|9263||
Heemsen Lichtenmoor|NI|236|52708|9304||
Heeren|ST|326|52543|11886||
Heerstedt|NI|54|53465|8758||
Hefersweiler|RP|175|49600|7683||
Heichelheim|TH|364|51050|11317||
Heideblick|BB|56|51813|13655||
Heideblick Beesdau|BB|56|51792|13740||
Heideblick Bornsdorf|BB|56|51773|13694||
Heideblick Falkenberg|BB|56|51852|13568||
Heideblick Gehren|BB|56|51803|13647||
Heideblick Goßmar|BB|56|51820|13700||
Heideblick Langengrassau|BB|56|51833|13642||
Heideblick Pitschen-Pickel|BB|56|51872|13590||
Heideblick Riedebeck|BB|56|51806|13680||
Heideblick Waltersdorf|BB|56|51822|13650||
Heideblick Weißack|BB|56|51750|13694||
Heideblick Wüstermarke|BB|56|51818|13600||
Heideeck|BB|76|51833|13200||
Heidekamp|SH|172|53850|10500||
Heideland|TH|298|51000|11914||
Heidenburg|RP|28|49800|6917||
Heidenrod|HE|288|50165|7954||
Heidersdorf|SN|86|50683|13400||
Heidesheim am Rhein|RP|204|50000|8126||
Heidhof|MV|193|53173|11229||
Heidmoor|SH|170|53833|9850||
Heidmühlen|SH|170|53967|10083||
Heidweiler|RP|28|49917|6750||
Heilbach|RP|75|50050|6283||
Heilberscheid|RP|369|50417|7883||
Heilenbach|RP|75|50067|6467||
Heiligenfelde|ST|326|52828|11497||
Heiligengrabe Blandikow|BB|261|53117|12383||
Heiligengrabe Blesendorf|BB|261|53200|12333||
Heiligengrabe Blumenthal|BB|270|53083|12367||
Heiligengrabe Grabow bei Blumenthal|BB|261|53083|12400||
Heiligengrabe Jabel|BB|261|53167|12433||
Heiligengrabe Liebenthal|BB|261|53150|12400||
Heiligengrabe Maulbeerwalde|BB|261|53183|12350||
Heiligengrabe Papenbruch|BB|261|53133|12433||
Heiligengrabe Rosenwinkel|BB|270|53050|12367||
Heiligengrabe Wernikow|BB|261|53217|12433||
Heiligengrabe Zaatzke|BB|261|53183|12400||
Heiligenhagen|MV|292|54009|11935||
Heiligenmoschel|RP|148|49550|7767||
Heiligenstedtenerkamp|SH|171|53900|9468||
Heiligenthal|NI|197|53221|10336||
Heiligenthal|ST|206|51609|11633||
Heilingen|TH|301|50771|11461||
Heilshoop|SH|172|53883|10533||
Heimbach|RP|31|49617|7250||
Heimborn|RP|369|50700|7750||
Heimburg|ST|125|51823|10911||
Heimweiler|RP|18|49756|7493||
Heinersbrück|BB|321|51820|14507||
Heinersreuth|BY|24|49967|11533||
Heiningen|NI|375|52069|10555||
Heinkenborstel|SH|168|54133|9750||
Heinrichsberg|ST|44|52273|11736||
Heinrichsruh|MV|354|53644|13922||
Heinrichsthal|BY|13|50071|9343||
Heinrichswalde|MV|354|53613|13779||
Heinsdorfergrund|SN|353|50622|12372||
Heinsen|NI|142|51883|9433||
Heinzenbach|RP|282|49967|7417||
Heinzenberg|RP|18|49817|7483||
Heinzenhausen|RP|175|49633|7600||
Heisdorf|RP|75|50133|6433||
Helbedündorf|TH|176|51350|10617||
Heldenstein|BY|221|48250|12367||
Helle|BB|270|53168|12033||
Hellerau|SN|68|51117|13750||
Hellertshausen|RP|31|49817|7283||
Hellschen-Heringsand-Unterschaar|SH|161|54200|8850||
Helmenzen|RP|4|50694|7620||
Helmeroth|RP|4|50733|7733||
Helmsdorf|TH|73|51300|10350||
Helmstorf|SH|167|54283|10600||
Helpsen Helpsen|NI|306|52311|9117||
Helpsen Kirchhorsten|NI|306|52303|9132||
Helpsen Südhorsten|NI|306|52297|9126||
Helpt|MV|209|53506|13594||
Helse|SH|161|53975|9010||
Helvesiek|NI|294|53216|9492||
Hemleben|TH|176|51250|11217||
Hemme|SH|161|54283|9017||
Hemmelzen|RP|4|50693|7582||
Hemmersheim|BY|232|49563|10096||
Hemsloh|NI|62|52600|8509||
Hemstedt|ST|5|52567|11430||
Henau|RP|282|49867|7500||
Henfstädt|TH|136|50516|10587||
Henneberg|TH|307|50492|10355||
Hennersdorf|BB|76|51637|13607||
Hennickendorf|BB|218|52508|13852||
Henningen|ST|5|52843|10964||
Hennstedt|SH|171|54033|9717||
Henschleben|TH|333|51133|10967||
Henschtal|RP|175|49467|7400||
Henstedt-Ulzburg|SH|170|53805|9974||
Hentern|RP|340|49617|6700||
Hepberg|BY|74|48822|11462||
Heppenheim (Bergstraße)|HE|26|49641|8637||
Herbersdorf|BB|336|51862|13295||
Herborn|RP|31|49767|7300||
Herbstadt|BY|290|50333|10500||
Herbstmühle|RP|75|50000|6217||
Herchweiler|RP|175|49514|7294||
Hergatz|BY|189|47650|9833||
Hergenfeld|RP|18|49900|7767||
Hergenroth|RP|369|50583|7975||
Hergersweiler|RP|334|49096|8092||
Heringsdorf|MV|354|53950|14167||
Herl|RP|340|49733|6817||
Hermerode|ST|206|51598|11286||
Hermsdorf|BB|247|51406|13894||
Hermsdorf/Erzgebirge|SN|332|50750|13633||
Herold|RP|284|50277|7932||
Heroldishausen|TH|347|51133|10517||
Heroldstatt|BW|2|48447|9668||
Heroldstatt Ennabeuren|BW|2|48443|9651||
Heroldstatt Sontheim|BW|2|48447|9673||
Herpf|TH|307|50578|10333||
Herren-Sulzbach|RP|175|49650|7533||
Herrengosserstedt|ST|42|51142|11476||
Herrenhof|TH|110|50842|10687||
Herresbach|RP|208|50367|7017||
Herrmannsacker|TH|237|51550|10867||
Herrnschwende|TH|333|51217|11000||
Herrstein|RP|31|49783|7333||
Herschbach|RP|369|50583|7733||
Herschbach (Oberwesterwald)|RP|369|50500|7933||
Herschberg|RP|335|49305|7548||
Herschbroich|RP|0|50367|6967||
Herschdorf|TH|144|50629|11049||
Hersdorf|RP|356|50167|6517||
Herxheim bei Landau/Pfalz|RP|334|49141|8222||
Herxheimweyher|RP|334|49152|8255||
Herzberg|BB|261|52903|12970||
Herzberg|MV|193|53531|11928||
Herzebrock-Clarholz|NW|118|51900|8217||
Herzfeld|MV|193|53324|11765||
Herzfeld|RP|75|50133|6217||
Herzfelde|BB|218|52482|13852||
Herzfelde|BB|343|53198|13603||
Herzsprung|BB|343|52976|13988||
Hespe Hespe-Hiddensen|NI|306|52334|9105||
Hespe Levesen|NI|306|52321|9119||
Hespe Stemmen|NI|306|52320|9106||
Hessen|ST|125|52017|10783||
Hesseneck|HE|248|49570|9063||
Hesweiler|RP|51|50050|7283||
Heteborn|ST|125|51893|11292||
Hetschburg|TH|364|50913|11300||
Hettenhausen|RP|335|49333|7550||
Hettenrodt|RP|31|49740|7254||
Hetzenhausen|BY|96|48317|11667||
Heuchelheim-Klingen|RP|334|49145|8055||
Heuckewalde|ST|42|50966|12153||
Heuersdorf|SN|184|51118|12391||
Heuerßen Heuerßen|NI|306|52329|9279||
Heuerßen Kobbensen|NI|306|52338|9290||
Heukewalde|TH|3|50833|12267||
Heupelzen|RP|4|50717|7617||
Heuthen|TH|73|51332|10222||
Heuweiler|BW|39|48050|7900||
Heuzert|RP|369|50699|7760||
Heyen|NI|142|52010|9504||
Heygendorf|TH|176|51351|11362||
Heynitz|SN|210|51093|13383||
Heßles|TH|307|50752|10407||
Hilbersdorf|SN|217|50910|13397||
Hilbersdorf|TH|112|50817|12150||
Hildebrandshausen|TH|347|51200|10215||
Hilgenroth|RP|4|50733|7650||
Hilkenbrook|NI|79|52983|7700||
Hillerse|NI|108|52417|10400||
Hillersleben|ST|44|52282|11478||
Hillesheim|RP|204|49776|8256||
Hillgroven|SH|161|54217|8883||
Hillmersdorf|BB|76|51709|13487||
Hilscheid|RP|28|49733|7000||
Hilst|RP|335|49133|7533||
Himmelpfort|BB|246|53178|13228||
Himmighofen|RP|284|50212|7766||
Hindenberg|BB|247|51853|13846||
Hindenburg|ST|326|52755|11929||
Hingstheide|SH|171|53900|9750||
Hinrichshagen|MV|209|53615|12668||
Hinrichshagen|MV|354|54083|13333||
Hinsdorf|ST|11|51722|12152||
Hinte Canhusen|NI|15|53443|7210||
Hinte Cirkwehrum|NI|15|53437|7172||
Hinte Groß Midlum|NI|15|53411|7160||
Hinte Hinte|NI|15|53416|7194||
Hinte Loppersum|NI|15|53426|7236||
Hinte Osterhusen|NI|15|53420|7205||
Hinte Suurhusen|NI|15|53413|7221||
Hinte Westerhusen|NI|15|53411|7180||
Hintersee|MV|354|53631|14258||
Hintertiefenbach|RP|31|49733|7350||
Hinterweiler|RP|356|50236|6756||
Hinzenburg|RP|340|49667|6733||
Hinzert-Pölert|RP|340|49700|6900||
Hinzweiler|RP|175|49583|7550||
Hirschberg|RP|284|50379|7925||
Hirschberg|TH|299|50405|11818||
Hirschfeld|RP|282|49898|7242||
Hirschfeld|TH|112|50950|12183||
Hirschfelde|BB|22|52637|13799||
Hirschfelde Dittelsdorf|SN|115|50950|14883||
Hirschhorn|RP|148|49520|7679||
Hirschroda|ST|42|51206|11685||
Hirschstein|SN|210|51258|13400||
Hirschthal|RP|335|49033|7750||
Hirten|RP|208|50333|7100||
Hirz-Maulsbach|RP|4|50683|7483||
Hisel|RP|75|49963|6374||
Hittbergen|NI|197|53344|10589||
Hitzacker Bahrendorf|NI|196|53187|10946||
Hitzacker Grabau|NI|196|53128|11084||
Hitzacker Gut Hagen|NI|196|53144|11023||
Hitzacker Harlingen|NI|196|53150|10981||
Hitzacker Hitzacker|NI|196|53148|11044||
Hitzacker Kähmen|NI|196|53119|11054||
Hitzacker Leitstade|NI|196|53157|10903||
Hitzacker Meudelfitz|NI|196|53161|10993||
Hitzacker Meudelfitz, Eichengrund|NI|196|53154|11016||
Hitzacker Meudelfitz, Gut Meudelfitz|NI|196|53161|11008||
Hitzacker Nienwedel|NI|196|53135|11006||
Hitzacker Posade|NI|196|53157|10963||
Hitzacker Pussade|NI|196|53148|10985||
Hitzacker Sarchem|NI|196|53148|11002||
Hitzacker Seerau|NI|196|53128|11055||
Hitzacker Tiesmesland|NI|196|53190|10979||
Hitzacker Tießau|NI|196|53180|10984||
Hitzacker Wietzetze bei Hitzacker|NI|196|53184|10931||
Hitzacker Wussegel|NI|196|53059|11079||
Hitzhofen|BY|74|48850|11317||
Hobeck|ST|147|52077|12041||
Hochborn|RP|7|49724|8201||
Hochheim|TH|110|51017|10667||
Hochscheid|RP|28|49883|7217||
Hochstein|RP|66|49577|7842||
Hochstätten|RP|18|49767|7833||
Hockweiler|RP|340|49703|6692||
Hodorf|SH|171|53901|9430||
Hoffeld|RP|0|50367|6817||
Hoffeld|SH|168|54200|10000||
Hofreuth bei Wörnsmühl|BY|214|47833|11917||
Hohen Demzin|MV|292|53721|12544||
Hohen Pritz|MV|193|53629|11892||
Hohen Sprenz|MV|292|53911|12195||
Hohen Viecheln|MV|239|53784|11511||
Hohen Wangelin|MV|209|53612|12423||
Hohen-Sülzen|RP|7|49619|8226||
Hohenahr|HE|178|50669|8490||
Hohenaltheim|BY|65|48784|10535||
Hohenberg-Krusemark|ST|326|52725|11947||
Hohenbollentin|MV|209|53788|13021||
Hohenbrück-Neu Schadow|BB|56|52093|13916||
Hohenbrünzow|MV|209|53816|13142||
Hohenbucko|BB|76|51767|13467||
Hohendorf|MV|354|54029|13731||
Hohendubrau|SN|115|51244|14671||
Hohenerxleben|ST|305|51852|11655||
Hohenfelde|MV|292|54081|11913||
Hohenfelde|SH|171|53843|9623||
Hohenfelde|SH|172|53633|10467||
Hohenfelden|TH|364|50878|11161||
Hohenfels|BW|159|47885|9108||
Hohenfels-Essingen|RP|356|50250|6733||
Hohenfinow|BB|22|52813|13925||
Hohengandern|TH|73|51373|9948||
Hohengöhren|ST|326|52615|12039||
Hohenhorn|SH|163|53476|10365||
Hohenkirchen|TH|110|50850|10700||
Hohenleimbach|RP|0|50417|7067||
Hohenlepte|ST|11|51955|12010||
Hohenmocker|MV|209|53819|13177||
Hohenreinkendorf|BB|343|53230|14330||
Hohenroda|HE|135|50800|9900||
Hohenroth|BY|290|50317|10183||
Hohensaaten|BB|218|52874|14142||
Hohenseefeld|BB|336|51890|13305||
Hohenselchow|BB|343|53205|14281||
Hohenstadt|BW|114|48544|9664||
Hohenstein|BW|280|48332|9333||
Hohenstein|HE|288|50200|8067||
Hohenstein|TH|237|51489|10580||
Hohenstein Bernloch|BW|280|48359|9333||
Hohenstein Eglingen|BW|280|48351|9428||
Hohenstein Meidelstetten|BW|280|48346|9309||
Hohenstein Oberstetten|BW|280|48331|9331||
Hohenstein Ödenwaldstetten|BW|280|48349|9374||
Hohentramm|ST|5|52708|11146||
Hohenwart|BY|265|48594|11383||
Hohenwarte|TH|301|50600|11483||
Hohenwulsch|ST|326|52672|11600||
Hohenwutzen|BB|218|52844|14118||
Hohenziatz|ST|147|52181|12050||
Hohenzieritz|MV|209|53442|13098||
Hohenöllen|RP|175|49617|7633||
Hohenölsen|TH|112|50742|12086||
Hohes Kreuz|TH|73|51417|10100||
Hohlstedt|TH|364|50960|11478||
Hohne|NI|46|52587|10376||
Hohnhorst Hohnhorst|NI|306|52369|9372||
Hohnhorst Ohndorf|NI|306|52355|9350||
Hohnhorst Rehren A.R.|NI|306|52373|9341||
Hohnstorf (Elbe)|NI|197|53367|10550||
Hohwacht|SH|167|54321|10670||
Hohwald|SN|332|51044|14225||
Holdenstedt|ST|206|51476|11446||
Holdorf|MV|239|53730|11063||
Holenberg|NI|142|51917|9583||
Holldorf|MV|209|53465|13271||
Hollen|NI|54|53425|8705||
Hollenbek|SH|163|53591|10820||
Hollern-Twielenfleth|NI|323|53600|9550||
Hollingstedt|SH|161|54290|9225||
Hollnich|RP|282|50067|7483||
Hollnseth|NI|54|53583|9100||
Holm|SH|164|54833|8867||
Holste|NI|260|53367|8833||
Holstenniendorf|SH|171|54042|9348||
Holsthum|RP|75|49894|6413||
Holt|SH|169|54817|9150||
Holtgast|NI|374|53630|7575||
Holthusen|MV|193|53541|11354||
Holungen|TH|73|51492|10394||
Holzbach|RP|282|49950|7533||
Holzbunge|SH|168|54383|9700||
Holzdorf|SH|168|54550|9883||
Holzen|NI|142|51933|9667||
Holzerath|RP|340|49680|6761||
Holzhausen|ST|326|52628|11546||
Holzheim|BY|65|48611|10948||
Holzheim|RP|284|50354|8048||
Holzheim am Forst|BY|275|49148|11998||
Holzkirch|BW|2|48531|9995||
Holzkirchen|BY|380|49781|9680||
Holzsußra|TH|176|51283|10683||
Homberg|RP|175|49650|7517||
Homberg|RP|369|50642|8106||
Hommerdingen|RP|75|49917|6317||
Honerath|RP|0|50383|6900||
Honigsee|SH|167|54233|10183||
Hontheim|RP|28|50067|6983||
Hooge|SH|164|54570|8548||
Hoort|MV|193|53482|11360||
Hopfgarten|TH|364|50983|11267||
Hoppenrade|BB|270|53036|12062||
Hoppenrade|MV|292|53728|12273||
Hoppstädten|RP|175|49700|7533||
Hopsten|NW|325|52382|7602||
Horath|RP|28|49811|6986||
Horbach|RP|18|49817|7517||
Horbach|RP|335|49333|7650||
Horbach|RP|369|50373|7853||
Horbruch|RP|31|49883|7233||
Horburg-Maßlau|ST|300|51367|12175||
Horhausen|RP|284|50367|7900||
Horka|SN|115|51300|14900||
Horla|ST|206|51532|11178||
Horn|RP|282|50050|7533||
Hornbek|SH|163|53567|10633||
Hornburg|ST|206|51454|11588||
Hornow-Wadelsdorf|BB|321|51625|14492||
Hornsömmern|TH|347|51217|10817||
Horperath|RP|356|50250|6950||
Horrweiler|RP|204|49900|7967||
Horschbach|RP|175|49583|7533||
Horst|MV|355|54136|13222||
Horst|SH|163|53633|10767||
Horstdorf|ST|373|51820|12429||
Horstedt|SH|164|54525|9066||
Hosena|BB|247|51455|14025||
Hosten|RP|75|49900|6617||
Hottelstedt|TH|364|51038|11229||
Hottenbach|RP|31|49825|7298||
Hottendorf|ST|5|52531|11532||
Hoyerhagen|NI|236|52833|9083||
Hoyershausen|NI|137|52019|9754||
Hoßkirch|BW|272|47950|9450||
Hude|SH|164|54383|9217||
Hugoldsdorf|MV|355|54150|12754||
Huje|SH|171|53977|9434||
Hummelfeld|SH|168|54467|9717||
Hummelshain|TH|298|50767|11633||
Hummeltal|BY|24|49900|11517||
Humptrup|SH|164|54867|8867||
Hundeluft|ST|373|51968|12341||
Hundhaupten|TH|112|50833|11983||
Hundsbach|RP|18|49717|7550||
Hundsdorf|RP|369|50470|7702||
Hundshübel|SN|86|50544|12571||
Hungenroth|RP|282|50133|7600||
Hunzel|RP|284|50249|7837||
Hupperath|RP|28|50000|6833||
Husby|SH|169|54767|9583||
Häg-Ehrsberg|BW|194|47742|7908||
Hägen|SH|161|54254|9151||
Hämelhausen|NI|236|52781|9283||
Hämerten|ST|326|52590|11987||
Härtlingen|RP|369|50524|7916||
Häuslingen|NI|128|52810|9392||
Höchstberg|RP|356|50250|7000||
Höchstenbach|RP|369|50634|7745||
Höchstädt im Fichtelgebirge|BY|378|50100|12083||
Höckendorf|SN|332|50925|13589||
Hödingen|ST|44|52303|11104||
Höfer|NI|46|52683|10250||
Högel|SH|164|54650|9067||
Högersdorf|SH|170|53917|10283||
Högsdorf|SH|167|54250|10617||
Höhbeck|NI|196|53056|11434||
Höhbeck Brünkendorf|NI|196|53055|11433||
Höhbeck Pevestorf|NI|196|53058|11453||
Höhbeck Restorf|NI|196|53042|11444||
Höhbeck Schwedenschanze|NI|196|53072|11438||
Höhbeck Vietze|NI|196|53069|11406||
Höhenland|BB|218|52753|13882||
Höhenland Leuenberg|BB|218|52723|13870||
Höhenland Steinbeck|BB|218|52759|13875||
Höhenland Wölsickendorf-Wollenberg|BB|218|52779|13901||
Höhenland Wölsickendorf-Wollenberg, Wollenberg|BB|218|52794|13898||
Höhenland Wölsickendorf-Wollenberg, Wölsickendorf|BB|218|52764|13905||
Höhfröschen|RP|335|49250|7567||
Höhndorf|SH|167|54367|10367||
Hömberg|RP|284|50333|7783||
Hönningen|RP|0|50467|6950||
Hönow|BB|218|52547|13638||
Höringen|RP|66|49556|7796||
Hörnum|SH|164|54757|8288||
Hörscheid|RP|356|50217|6867||
Hörschhausen|RP|356|50250|6933||
Hörselberg|TH|360|50972|10418||
Hörsingen|ST|44|52279|11155||
Hörsten|SH|168|54233|9583||
Hörup|SH|169|54743|9102||
Hövede|SH|161|54250|9300||
Hövels|RP|4|50783|7767||
Höwisch|ST|5|52874|11614||
Hübingen|RP|369|50359|7846||
Hübitz|ST|206|51595|11553||
Hüblingen|RP|369|50567|8083||
Hüde|NI|62|52484|8381||
Hüffler|RP|175|49500|7383||
Hülseburg|MV|193|53513|11194||
Hülsede Hülsede|NI|306|52250|9361||
Hülsede Meinsen|NI|306|52255|9353||
Hülsede Schmarrie|NI|306|52243|9374||
Hümmel|RP|0|50467|6783||
Hümmerich|RP|235|50567|7492||
Hümpfershausen|TH|307|50667|10233||
Hünfelden|HE|188|50329|8148||
Hünstetten|HE|288|50233|8183||
Hürtgenwald|NW|70|50717|6367||
Hüsby|SH|169|54500|9483||
Hüselitz|ST|326|52509|11809||
Hüttblek|SH|170|53833|10067||
Hütten|RP|75|50017|6250||
Hütten|SH|168|54433|9717||
Hüttenberg|HE|178|50521|8576||
Hütterscheid|RP|75|50000|6383||
Hüttingen|RP|75|49930|6297||
Hüttingen an der Kyll|RP|75|49967|6583||
Hüven|NI|79|52783|7517||
Ibach|BW|358|47733|8067||
Ichstedt|TH|176|51383|11200||
Idelberg|RP|4|50717|7717||
Iden|ST|326|52780|11913||
Idenheim|RP|75|49900|6567||
Idesheim|RP|75|49876|6575||
Idstedt|SH|169|54583|9517||
Iffelsdorf|BY|310|49500|12175||
Igling|BY|180|48067|10800||
Ihleburg|ST|147|52331|11916||
Ihlewitz|ST|206|51644|11684||
Ihlow|BB|218|52619|14071||
Ihlow|BB|336|51867|13338||
Ihlow|NI|15|53410|7403||
Ihlow Bangstede|NI|15|53421|7394||
Ihlow Barstede|NI|15|53433|7371||
Ihlow Ihlowerfehn|NI|15|53392|7430||
Ihlow Ludwigsdorf|NI|15|53415|7454||
Ihlow Ochtelbur|NI|15|53408|7371||
Ihlow Ostersander|NI|15|53421|7521||
Ihlow Riepe|NI|15|53395|7348||
Ihlow Riepsterhammrich|NI|15|53377|7319||
Ihlow Simonswolde|NI|15|53371|7400||
Ihlow Westerende-Holzloog|NI|15|53442|7400||
Ihlow Westerende-Kirchloog|NI|15|53437|7423||
Ilbesheim|RP|66|49690|8075||
Illerich|RP|51|50200|7183||
Illerkirchberg|BW|2|48317|10017||
Illesheim|BY|232|49480|10382||
Ilmtal|TH|144|50733|11083||
Immekath|ST|5|52626|11082||
Immenstedt|SH|164|54358|9233||
Immerath|RP|356|50133|6950||
Immert|RP|28|49767|7017||
Immesheim|RP|66|49636|8105||
Impflingen|RP|334|49162|8113||
Imsweiler|RP|66|49600|7800||
Ingelbach|RP|4|50683|7708||
Ingeleben|NI|132|52107|10873||
Ingendorf|RP|75|49933|6450||
Ingenried|BY|362|47817|10783||
Ingersheim|BW|191|48961|9176||
Insel|ST|326|52562|11754||
Insel Hiddensee|MV|355|54549|13104||
Insel Poel|MV|239|54000|11433||
Insul|RP|0|50433|6917||
Ippenschied|RP|18|49867|7633||
Irmenach|RP|28|49924|7189||
Irmtraut|RP|369|50550|8067||
Irndorf|BW|341|48067|8967||
Irrhausen|RP|75|50067|6200||
Isenburg|RP|235|50483|7600||
Isernhagen|NI|276|52433|9850||
Isert|RP|4|50733|7700||
Isselbach|RP|284|50400|7900||
Isseroda|TH|364|50956|11220||
Issersheilingen|TH|347|51200|10650||
Issigau|BY|140|50375|11721||
Isterberg|NI|111|52350|7150||
Itzgrund|BY|50|50150|10900||
Iven|MV|354|53796|13430||
Ivenack|MV|209|53711|12969||
Ivenrode|ST|44|52273|11231||
Jabel|MV|209|53538|12545||
Jachenau|BY|19|47606|11434||
Jacobsdorf Jacobsdorf|BB|249|52334|14418||
Jacobsdorf Petersdorf bei Briesen|BB|249|52367|14350||
Jacobsdorf Pillgram|BB|249|52333|14400||
Jacobsdorf Sieversdorf|BB|249|52383|14367||
Jade|NI|368|53384|8241||
Jaebetz|MV|209|53320|12368||
Jagel|SH|169|54456|9538||
Jagsal|BB|76|51687|13354||
Jahrsdorf|SH|168|54067|9633||
Jahrstedt|ST|5|52560|10977||
Jakobsdorf|MV|355|54233|12932||
Jakobsweiler|RP|66|49617|7950||
Jameln Breese im Bruche|NI|196|53052|11091||
Jameln Breselenz|NI|196|53038|11061||
Jameln Breustian|NI|196|53033|11034||
Jameln Hoheluft|NI|196|53047|11022||
Jameln Jameln|NI|196|53041|11077||
Jameln Jamelner Mühle|NI|196|53046|11097||
Jameln Langenhorst|NI|196|53043|11118||
Jameln Mehlfien|NI|196|53044|11009||
Jameln Platenlaase|NI|196|53032|11007||
Jameln Teichlosen|NI|196|53035|11023||
Jameln Volkfien|NI|196|53043|11033||
Jameln Wibbese|NI|196|53051|11001||
Jamlitz|BB|56|51991|14361||
Janisroda|ST|42|51108|11782||
Janneby|SH|169|54633|9300||
Japenzin|MV|354|53769|13453||
Jarchau|ST|326|52655|11896||
Jardelund|SH|169|54833|9200||
Jeber-Bergfrieden|ST|373|51984|12350||
Jeckenbach|RP|18|49717|7600||
Jeeben|ST|5|52682|11091||
Jeetze|ST|5|52742|11423||
Jeggau|ST|5|52538|11206||
Jeggeleben|ST|5|52758|11296||
Jelmstorf|NI|344|53101|10522||
Jenalöbnitz|TH|298|50950|11700||
Jennewitz|MV|292|54094|11789||
Jerchel|BB|126|52488|12343||
Jerchel|ST|5|52468|11321||
Jerchel|ST|326|52461|11945||
Jersleben|ST|44|52244|11580||
Jesendorf|MV|239|53804|11600||
Jeserig|BB|269|52086|12451||
Jeseritz|ST|5|52444|11308||
Jessen (Elster)|ST|373|51814|12987||
Jessen (Elster) Arnsdorf|ST|373|51821|12951||
Jessen (Elster) Battin|ST|373|51768|12904||
Jessen (Elster) Buschkuhnsdorf|ST|373|51813|13147||
Jessen (Elster) Dixförda|ST|373|51809|13036||
Jessen (Elster) Düßnitz|ST|373|51729|12878||
Jessen (Elster) Gentha|ST|373|51851|12901||
Jessen (Elster) Gerbisbach|ST|373|51750|12949||
Jessen (Elster) Gorsdorf-Hemsendorf|ST|373|51797|12876||
Jessen (Elster) Grabo|ST|373|51773|12934||
Jessen (Elster) Großkorga|ST|373|51805|13084||
Jessen (Elster) Holzdorf|ST|373|51780|13125||
Jessen (Elster) Jessen (Elster)|ST|373|51777|12960||
Jessen (Elster) Kleindröben|ST|373|51744|12840||
Jessen (Elster) Kleinkorga|ST|373|51816|13082||
Jessen (Elster) Klossa|ST|373|51782|13051||
Jessen (Elster) Kremitz|ST|373|51763|13108||
Jessen (Elster) Leipa|ST|373|51835|12942||
Jessen (Elster) Linda|ST|373|51858|13106||
Jessen (Elster) Lindwerder|ST|373|51828|13031||
Jessen (Elster) Lüttchenseyda|ST|373|51859|12895||
Jessen (Elster) Mark Zwuschen|ST|373|51915|12965||
Jessen (Elster) Mellnitz|ST|373|51907|12915||
Jessen (Elster) Morxdorf|ST|373|51906|12941||
Jessen (Elster) Mönchenhöfe|ST|373|51785|13066||
Jessen (Elster) Mügeln|ST|373|51855|13026||
Jessen (Elster) Neuerstadt|ST|373|51831|13124||
Jessen (Elster) Rade|ST|373|51755|12888||
Jessen (Elster) Reicho|ST|373|51806|13121||
Jessen (Elster) Ruhlsdorf|ST|373|51820|12913||
Jessen (Elster) Schadewalde|ST|373|51870|12891||
Jessen (Elster) Schweinitz|ST|373|51796|13026||
Jessen (Elster) Schöneicho|ST|373|51750|12916||
Jessen (Elster) Seyda|ST|373|51883|12907||
Jessen (Elster) Steinsdorf|ST|373|51826|13074||
Jessenitz|MV|193|53270|11087||
Jessern|BB|56|52024|14194||
Jettenbach|BY|221|48167|12383||
Jettenbach|RP|175|49535|7557||
Jettingen|BW|43|48575|8786||
Jever Jever|NI|99|53570|7890||
Joldelund|SH|164|54650|9133||
Jonaswalde|TH|3|50833|12300||
Jonsdorf|SN|115|50850|14700||
Jossgrund|HE|199|50179|9458||
Jucken|RP|75|50050|6233||
Juliusburg|SH|163|53417|10500||
Jämlitz-Klein Düben|BB|321|51567|14642||
Jörl|SH|169|54600|9300||
Jößnitz|SN|353|50500|12133||
Jübar|ST|5|52689|10909||
Jückelberg|TH|3|50927|12629||
Jüdenberg|ST|373|51750|12415||
Jühnsdorf|BB|336|52301|13385||
Jürgenstorf|MV|209|53661|12905||
Jütrichau|ST|11|51937|12130||
Jützenbach|TH|73|51526|10380||
Kaaks|SH|171|53990|9470||
Kabelhorst|SH|165|54217|10917||
Kablow|BB|56|52297|13718||
Kade|ST|147|52379|12267||
Kaden|RP|369|50548|7915||
Kahla|BB|76|51468|13566||
Kahlwinkel|ST|42|51215|11479||
Kahrstedt|ST|5|52709|11429||
Kaifenheim|RP|51|50245|7226||
Kail|RP|51|50183|7233||
Kaisborstel|SH|171|54014|9481||
Kaiser-Wilhelm-Koog|SH|161|53950|8933||
Kakau|ST|373|51804|12433||
Kakerbeck|ST|5|52669|11278||
Kalbach|HE|100|50404|9683||
Kalbe|NI|294|53293|9551||
Kalbsrieth|TH|176|51342|11340||
Kalenborn|RP|0|50550|7000||
Kalenborn|RP|51|50267|7083||
Kalenborn-Scheuern|RP|356|50250|6600||
Kalkofen|RP|66|49733|7833||
Kalletal|NW|190|52122|8960||
Kallinchen|BB|336|52212|13560||
Kallmerode|TH|73|51350|10300||
Kalt|RP|208|50267|7395||
Kaltenborn|RP|0|50400|7017||
Kaltenbrunn, Oberpfalz|BY|233|49650|11950||
Kaltenholzhausen|RP|284|50300|8100||
Kaltenlengsfeld|TH|307|50641|10192||
Kaltensundheim|TH|307|50606|10156||
Kaltental|BY|259|47900|10750||
Kalübbe|SH|167|54117|10283||
Kambs|MV|209|53317|12565||
Kamern|ST|326|52748|12112||
Kamin|MV|292|53989|11738||
Kammeltal|BY|117|48383|10367||
Kammerforst|RP|369|50463|7676||
Kammerforst|TH|347|51122|10423||
Kammin|MV|354|53977|13404||
Kamminke|MV|354|53873|14207||
Kammlach|BY|348|48050|10417||
Kampen|SH|164|54954|8342||
Kankelau|SH|163|53550|10567||
Kanzach|BW|29|48078|9559||
Kanzem|RP|340|49667|6578||
Kapellen-Drusweiler|RP|334|49102|8031||
Kapellendorf|TH|364|50975|11469||
Kaperich|RP|356|50250|7033||
Kappe|BB|246|52966|13439||
Kappel|RP|282|50000|7367||
Kappeln|RP|175|49683|7567||
Karbach|RP|282|50150|7617||
Karbow-Vietlübbe|MV|193|53400|12125||
Karby|SH|168|54624|9973||
Karenz|MV|193|53230|11344||
Karft|MV|193|53538|11043||
Kargow|MV|209|53510|12783||
Karin|MV|292|54007|11772||
Karith|ST|147|52107|11838||
Karl|RP|28|50050|6800||
Karlsbad|BW|149|48917|8500||
Karlsburg|MV|354|53972|13610||
Karlsdorf|TH|298|50800|11800||
Karlshausen|RP|75|50024|6228||
Karlstein am Main|BY|13|50049|9029||
Karlum|SH|164|54833|8967||
Karnin|MV|355|54302|12791||
Karnitz|MV|355|54354|13371||
Karolinenkoog|SH|161|54283|8967||
Karow|MV|193|53538|12258||
Karow|ST|147|52350|12317||
Karrenzin|MV|193|53338|11800||
Karstädt|MV|193|53288|11489||
Karwitz|NI|196|53083|11017||
Karwitz Dragahn|NI|196|53092|10975||
Karwitz Gamehlen|NI|196|53070|11027||
Karwitz Karwitz|NI|196|53087|11017||
Karwitz Lebbien|NI|196|53086|11029||
Karwitz Lenzen|NI|196|53090|11010||
Karwitz Nausen|NI|196|53089|11002||
Karwitz Pudripp|NI|196|53082|10937||
Karwitz Pudripp/Bahnhof|NI|196|53073|10944||
Karwitz Thunpadel|NI|196|53091|11028||
Kaschenbach|RP|75|49876|6480||
Kasdorf|RP|284|50206|7784||
Kasel-Golzig|BB|56|51933|13700||
Kasseburg|SH|163|53568|10416||
Kassieck|ST|5|52587|11485||
Kassow|MV|292|53879|12072||
Kastel-Staadt|RP|340|49567|6567||
Katharinenheerd|SH|164|54333|8833||
Katharinenrieth|ST|206|51409|11351||
Kathendorf|ST|44|52398|11135||
Kathlow|BB|321|51725|14484||
Kattendorf|SH|170|53843|10023||
Kattenes|RP|208|50252|7442||
Katzenbach|RP|66|49645|7809||
Katzow|MV|354|54047|13677||
Katzwinkel|RP|356|50250|6917||
Kauern|TH|112|50717|12083||
Kaulitz|ST|5|52880|11393||
Kausen|RP|4|50780|7890||
Kefferhausen|TH|73|51317|10283||
Kehlbach|RP|284|50259|7759||
Kehmstedt|TH|237|51467|10600||
Kehnert|ST|326|52343|11859||
Kehrberg|BB|270|53047|12187||
Kehrigk|BB|249|52162|13919||
Keidelheim|RP|282|49983|7500||
Keila|TH|299|50637|11662||
Kella|TH|73|51233|10083||
Kellenbach|RP|18|49850|7483||
Keltern|BW|81|48900|8583||
Kemberg Bergwitz|ST|373|51800|12583||
Kemberg Kemberg|ST|373|51762|12682||
Kemberg Klitzschena|ST|373|51817|12575||
Kemmen|BB|247|51734|13912||
Kemmenau|RP|284|50350|7750||
Kemnitz|BB|270|53139|12236||
Kempfeld|RP|31|49790|7246||
Kempten|BY|154|47720|10314||
Kentzlin|MV|209|53758|12975||
Kenz-Küstrow|MV|355|54340|12773||
Keppeshausen|RP|75|49967|6167||
Kerben|RP|208|50317|7367||
Kerkau|ST|5|52784|11430||
Kerken|NW|157|51450|6367||
Kerkow|BB|343|53037|13988||
Kernen im Remstal|BW|278|48808|9322||
Kerpen|RP|356|50310|6730||
Kerschenbach|RP|356|50350|6500||
Kescheid|RP|4|50667|7483||
Kesfeld|RP|75|50150|6233||
Kesseling|RP|0|50483|7017||
Kessin|MV|292|54062|12180||
Kesten|RP|28|49900|6950||
Kestert|RP|284|50183|7650||
Kettenhausen|RP|4|50717|7633||
Kettenheim|RP|7|49722|8113||
Ketzerbachtal|SN|210|51112|13311||
Kickeshausen|RP|75|50067|6250||
Kiehnwerder|BB|218|52632|14303||
Kiekebusch|BB|53|51724|14363||
Kiekebusch|BB|56|52346|13552||
Kienberg|BB|126|52663|12906||
Kienitz|BB|218|52673|14439||
Kiesby|SH|169|54621|9824||
Kieve|MV|209|53275|12594||
Kiliansroda|TH|364|50915|11372||
Kinding|BY|74|49002|11383||
Kinheim|RP|28|49967|7050||
Kinsau|BY|180|47883|10917||
Kinzenburg|RP|75|50117|6350||
Kipfenberg|BY|74|48953|11398||
Kirburg|RP|369|50683|7933||
Kirch Jesar|MV|193|53441|11279||
Kirch Mulsow|MV|292|53965|11701||
Kirchbarkau|SH|167|54211|10144||
Kirchberg|BY|82|48400|12050||
Kirchdorf|BY|153|48771|11904||
Kirchdorf|MV|355|54175|13275||
Kircheib|RP|4|50709|7460||
Kirchendemenreuth|BY|233|49783|12100||
Kirchgandern|TH|73|51384|9962||
Kirchheilingen|TH|347|51182|10709||
Kirchnüchel|SH|167|54200|10683||
Kirchsahr|RP|0|50522|6900||
Kirchscheidungen|ST|42|51245|11658||
Kirchspiel Garding|SH|164|54317|8783||
Kirchweiler|RP|356|50230|6745||
Kirchwistedt|NI|54|53424|8890||
Kirf|RP|340|49550|6483||
Kirnitzschtal|SN|332|50943|14247||
Kirrweiler|RP|175|49633|7500||
Kirsbach|RP|356|50333|7000||
Kirschkau|TH|299|50605|11887||
Kirschroth|RP|18|49767|7567||
Kisselbach|RP|282|50050|7617||
Kittendorf|MV|209|53625|12904||
Kittlitz|BB|247|51831|13916||
Kittlitz|SH|163|53664|10917||
Kittlitz|SN|115|51131|14676||
Klais|BY|103|47500|11283||
Klamp|SH|167|54300|10533||
Klanxbüll|SH|164|54864|8677||
Klappholz|SH|169|54617|9550||
Klausdorf|BB|336|52155|13406||
Klausdorf|MV|355|54404|13013||
Klein Ammensleben|ST|44|52218|11520||
Klein Barkau|SH|167|54233|10133||
Klein Behnitz|BB|126|52567|12708||
Klein Belitz|MV|292|53938|11966||
Klein Bengerstorf|MV|193|53418|10849||
Klein Bennebek|SH|169|54400|9450||
Klein Bünzow|MV|354|53930|13632||
Klein Döbbern|BB|321|51668|14345||
Klein Gartz|ST|5|52823|11319||
Klein Gladebrügge|SH|170|53917|10317||
Klein Gottschow|BB|270|53097|12004||
Klein Kussewitz|MV|292|54134|12243||
Klein Leine|BB|56|51974|14057||
Klein Luckow|MV|354|53553|13838||
Klein Lukow|MV|209|53534|13034||
Klein Meckelsen|NI|294|53300|9450||
Klein Oschersleben|ST|44|52008|11342||
Klein Pampau|SH|163|53512|10589||
Klein Radden|BB|247|51870|13880||
Klein Rheide|SH|169|54450|9483||
Klein Rodensleben|ST|44|52116|11439||
Klein Schwechten|ST|326|52717|11833||
Klein Trebbow|MV|239|53711|11372||
Klein Upahl|MV|292|53716|12061||
Klein Vielen|MV|209|53452|13028||
Klein Wesenberg|SH|172|53817|10550||
Klein Wittensee|SH|168|54383|9733||
Klein Woltersdorf|BB|270|53075|12185||
Klein Zecher|SH|163|53583|10867||
Klein-Mutz|BB|246|52967|13283||
Kleinau|ST|5|52800|11511||
Kleinbartloff|TH|73|51350|10383||
Kleinbockedra|TH|298|50850|11650||
Kleinbodungen|TH|237|51467|10533||
Kleinbrembach|TH|333|51133|11267||
Kleinbundenbach|RP|335|49317|7433||
Kleinebersdorf|TH|298|50817|11833||
Kleineutersdorf|TH|298|50783|11583||
Kleinfischlingen|RP|334|49263|8187||
Kleinhelmsdorf|ST|42|51035|11931||
Kleinich|RP|28|49900|7183||
Kleinkarlbach|RP|16|49539|8150||
Kleinkorga|ST|373|51815|13080||
Kleinkrausnik|BB|76|51735|13593||
Kleinlangenfeld|RP|75|50267|6483||
Kleinleinungen|ST|206|51478|11163||
Kleinmölsen|TH|333|51033|11117||
Kleinmühlingen|ST|305|51933|11750||
Kleinneuhausen|TH|333|51150|11283||
Kleinniedesheim|RP|286|49587|8322||
Kleinobringen|TH|364|51033|11317||
Kleinow|BB|270|53052|11958||
Kleinschwabhausen|TH|364|50932|11461||
Kleinsteinhausen|RP|335|49200|7467||
Kleinwelsbach|TH|347|51183|10667||
Klempau|SH|163|53767|10667||
Kletkamp|SH|167|54250|10633||
Klettgau|BW|358|47650|8400||
Klettstedt|TH|347|51150|10750||
Kletzin|MV|209|53923|13155||
Kletzke|BB|270|52996|12055||
Kleve|SH|161|54295|9124||
Kleve|SH|171|53967|9400||
Kleßen-Görne|BB|126|52717|12500||
Kliding|RP|51|50117|7050||
Klingelbach|RP|284|50276|7970||
Klings|TH|307|50650|10117||
Klinken|MV|193|53497|11671||
Klinkrade|SH|163|53717|10550||
Klitsche|ST|147|52480|12230||
Klixbüll|SH|164|54803|8896||
Klobikau|ST|300|51350|11833||
Klocksin|MV|209|53636|12541||
Kloddram|MV|193|53414|11005||
Kloschwitz|ST|300|51585|11756||
Kloster Neuendorf|ST|5|52526|11464||
Kloster Schäftlarn|BY|223|47989|11443||
Kloster Veßra|TH|136|50500|10650||
Klosterfelde|BB|22|52797|13479||
Klosterhäseler|ST|42|51164|11612||
Klosterkumbd|RP|282|50033|7533||
Klosterwalde|BB|343|53171|13562||
Klotzsche|SN|68|51110|13769||
Kludenbach|RP|282|49983|7367||
Kluis|MV|355|54472|13303||
Kläden|ST|5|52865|11435||
Kläden|ST|326|52632|11660||
Klöden|ST|373|51762|12832||
Klüden|ST|44|52408|11400||
Knapendorf|ST|300|51376|11938||
Knappensee|SN|23|51367|14322||
Knau|TH|299|50650|11720||
Kneese|MV|239|53650|10967||
Kneitlingen|NI|375|52175|10762||
Knopp-Labach|RP|335|49333|7500||
Knorrendorf|MV|209|53631|13066||
Knöringen|RP|334|49238|8144||
Knüllwald|HE|309|50977|9486||
Koberg|SH|163|53634|10524||
Koblentz|MV|354|53531|14132||
Kobrow|MV|193|53679|11809||
Kogel|MV|193|53498|10950||
Kogel|MV|209|53408|12415||
Kohren-Sahlis|SN|184|51019|12604||
Kolberg|BB|56|52244|13805||
Koldenbüttel|SH|164|54383|9067||
Kolkerheide|SH|164|54617|9133||
Kollig|RP|208|50267|7283||
Kollmoor|SH|171|53920|9594||
Kollow|SH|163|53467|10467||
Kollweiler|RP|148|49517|7583||
Kolochau|BB|76|51727|13318||
Kolrep|BB|270|53031|12286||
Kolverath|RP|356|50267|6967||
Kommen|RP|28|49883|7133||
Komptendorf|BB|321|51685|14473||
Konken|RP|175|49509|7354||
Konnersreuth|BY|337|50011|12227||
Kopp|RP|356|50183|6583||
Koppatz|BB|321|51696|14427||
Korbußen|TH|112|50883|12167||
Korgau|ST|373|51672|12750||
Korlingen|RP|340|49727|6725||
Korswandt|MV|354|53920|14161||
Korweiler|RP|282|50100|7417||
Kossebau|ST|326|52816|11565||
Kottenborn|RP|0|50350|6900||
Kotzen|BB|126|52633|12517||
Kotzenbüll|SH|164|54333|8904||
Koxhausen|RP|75|49983|6233||
Koßwig|BB|247|51777|14029||
Kraam|RP|4|50700|7533||
Krackow|MV|354|53344|14265||
Kradenbach|RP|356|50250|6850||
Kraftisried|BY|259|47779|10471||
Kraja|TH|237|51450|10517||
Krampfer|BB|270|53060|12019||
Kranenburg|NI|323|53606|9206||
Kranzberg|BY|96|48406|11612||
Kratzeburg|MV|209|53429|12941||
Kratzenburg|RP|282|50183|7550||
Krauschwitz|ST|42|51119|11973||
Krausnick-Groß Wasserburg|BB|56|52046|13849||
Krautheim|TH|364|51083|11300||
Krautscheid|RP|75|50067|6333||
Kreba-Neudorf|SN|115|51342|14692||
Kreien|MV|193|53408|12055||
Kreimbach-Kaulbach|RP|175|49550|7633||
Krembz|MV|239|53651|11061||
Kremkau|ST|326|52631|11451||
Kremmin|MV|193|53250|11598||
Krempdorf|SH|171|53833|9467||
Krempel|SH|161|54317|9033||
Krempermoor|SH|171|53877|9481||
Krempin|MV|292|54013|11711||
Krems II|SH|170|53983|10350||
Kretz|RP|208|50396|7362||
Kreuth|BY|214|47641|11745||
Kreuzbruch|BB|246|52840|13422||
Kreuzebra|TH|73|51350|10250||
Krevese|ST|326|52812|11693||
Krewelin|BB|246|52944|13386||
Kreypau|ST|300|51328|12043||
Kreßberg|BW|314|49133|10183||
Kriele|BB|126|52655|12556||
Krielow|BB|269|52417|12803||
Krien|MV|354|53830|13449||
Kriesow|MV|209|53734|13049||
Krina|ST|11|51655|12487||
Krinitz|MV|193|53167|11449||
Kritzow|MV|193|53446|12132||
Krogaspe|SH|168|54133|9933||
Krokau|SH|167|54400|10350||
Krombach|TH|73|51300|10133||
Kronprinzenkoog|SH|161|53967|8967||
Kronsgaard|SH|169|54733|9983||
Kronsmoor|SH|171|53908|9594||
Kronweiler|RP|31|49650|7267||
Kroppach|RP|369|50696|7740||
Kroppen|BB|247|51383|13800||
Krosigk|ST|300|51610|11934||
Krottelbach|RP|175|49467|7333||
Kruchten|RP|75|49900|6317||
Kruckow|MV|354|53901|13241||
Krugau|BB|56|52027|13983||
Krugsdorf|MV|354|53526|14085||
Krukow|MV|209|53520|13129||
Krukow|SH|163|53417|10483||
Krummbek|SH|167|54383|10400||
Krummenau|RP|31|49883|7267||
Krummendeich|NI|323|53831|9204||
Krummendiek|SH|171|53947|9416||
Krummensee|BB|22|52596|13693||
Krummhörn|NI|15|53440|7091||
Krummhörn Campen|NI|15|53400|7052||
Krummhörn Canum|NI|15|53426|7113||
Krummhörn Eilsum|NI|15|53474|7137||
Krummhörn Freepsum|NI|15|53417|7135||
Krummhörn Greetsiel|NI|15|53501|7094||
Krummhörn Grimersum|NI|15|53478|7173||
Krummhörn Groothusen|NI|15|53436|7064||
Krummhörn Hamswehrum|NI|15|53430|7051||
Krummhörn Jennelt|NI|15|53463|7132||
Krummhörn Loquard|NI|15|53389|7046||
Krummhörn Manslagt|NI|15|53458|7063||
Krummhörn Pewsum|NI|15|53434|7097||
Krummhörn Pilsum|NI|15|53484|7064||
Krummhörn Rysum|NI|15|53380|7035||
Krummhörn Upleward|NI|15|53422|7048||
Krummhörn Uttum|NI|15|53453|7156||
Krummhörn Visquard|NI|15|53468|7100||
Krummhörn Woltzeten|NI|15|53412|7091||
Krummhörn Woquard|NI|15|53431|7084||
Krummin|MV|354|54048|13846||
Krummwisch|SH|168|54333|9900||
Krumstedt|SH|161|54067|9183||
Krunkel|RP|4|50583|7500||
Krusenfelde|MV|354|53845|13396||
Krusenhagen|MV|239|53944|11534||
Krähenberg|RP|335|49333|7467||
Kröning|BY|181|48533|12367||
Kröppen|RP|335|49150|7533||
Krüden|ST|326|52923|11698||
Krümmel|RP|369|50537|7725||
Krüssau|ST|147|52274|12066||
Krüzen|SH|163|53400|10533||
Kublank|MV|209|53554|13505||
Kuchelmiß|MV|292|53682|12362||
Kuden|SH|161|53967|9183||
Kudensee|SH|171|53933|9217||
Kuhbier|BB|270|53148|12094||
Kuhfelde|ST|5|52783|11117||
Kuhlen|MV|193|53721|11612||
Kuhlhausen|ST|326|52784|12195||
Kuhnhöfen|RP|369|50533|7863||
Kuhs|MV|292|53858|12232||
Kuhsdorf|BB|270|53118|12107||
Kuhstorf|MV|193|53385|11248||
Kulpin|SH|163|53710|10695||
Kummer|MV|193|53330|11386||
Kummerow|MV|209|53768|12834||
Kummerow|MV|355|54296|12882||
Kummersdorf|BB|249|52271|13866||
Kummersdorf-Alexanderdorf|BB|336|52167|13417||
Kummersdorf-Gut|BB|336|52103|13376||
Kundert|RP|369|50719|7792||
Kunow|BB|270|52995|12133||
Kunrau|ST|5|52567|11018||
Kunreuth|BY|91|49682|11143||
Kurtscheid|RP|235|50533|7467||
Kurtschlag|BB|246|52999|13478||
Kuschkow|BB|56|52060|13958||
Kutzleben|TH|347|51200|10750||
Kyllburgweiler|RP|75|50050|6617||
Kyritz Drewen|BB|261|52983|12400||
Kyritz Holzhausen|BB|261|52917|12350||
Kyritz Kötzlin|BB|261|52900|12233||
Käbschütztal|SN|210|51148|13390||
Kämpfelbach|BW|81|48930|8645||
Kändler|SN|383|50856|12792||
Käshofen|RP|335|49333|7417||
Käthen|ST|326|52575|11659||
Köchelstorf|MV|239|53765|11096||
Köckte|ST|5|52525|11129||
Ködderitzsch|TH|364|51083|11500||
Köhlen|NI|54|53541|8875||
Köhn|SH|167|54350|10450||
Kölzin|MV|354|53963|13450||
Könderitz|ST|42|51087|12211||
Königerode|ST|125|51602|11202||
Königsau|RP|18|49850|7483||
Königsberg in Bayern|BY|127|50081|10568||
Königsborn|ST|147|52138|11754||
Königseggwald|BW|272|47933|9417||
Königsfeld|RP|0|50498|7177||
Königshain-Wiederau|SN|217|50971|12862||
Königsheim|BW|341|48100|8867||
Königshügel|SH|168|54333|9467||
Königshütte|ST|125|51743|10765||
Königsmark|ST|326|52799|11843||
Königsmoor|NI|124|53226|9680||
Königsmoos|BY|228|48667|11217||
Königstein im Taunus Falkenstein|HE|139|50181|8472||
Königstein im Taunus Mammolshain|HE|139|50181|8472||
Königstein im Taunus Schneidhain|HE|139|50167|8450||
Könnigde|ST|326|52634|11576||
Körba|BB|76|51805|13388||
Körbelitz|ST|147|52181|11783||
Körborn|RP|175|49567|7367||
Körchow|MV|193|53443|11063||
Kördorf|RP|284|50287|7921||
Kösching|BY|74|48814|11505||
Köselitz|ST|373|51957|12487||
Köthel|SH|163|53609|10509||
Kötschlitz|ST|300|51355|12171||
Kötterichen|RP|356|50240|6984||
Kötz|BY|117|48417|10283||
Köwerich|RP|340|49833|6883||
Kößlarn|BY|263|48367|13117||
Kühdorf|TH|112|50707|12111||
Kühlenthal|BY|14|48567|10817||
Kühlungsborn|MV|292|54150|11750||
Kühren|SH|167|54199|10260||
Kühren-Burkartshain|SN|184|51330|12826||
Kühsen|SH|163|53683|10617||
Kükels|SH|170|53900|10233||
Külz|RP|282|50007|7493||
Kümbdchen|RP|282|49983|7517||
Kümmernitztal|BB|270|53242|12158||
Küps|BY|173|50191|11267||
Küsel|ST|147|52229|12073||
Küssaberg|BW|358|47600|8320||
Küsten Karmitz|NI|196|53008|11063||
Küsten Klein Witzeetze|NI|196|53026|11009||
Küsten Krummasel|NI|196|53012|11048||
Küsten Oldemühle|NI|196|52998|11066||
Küsten Saggrian|NI|196|53020|11021||
Küsten Sallahn|NI|196|53025|10998||
Küsten Tolstefanz|NI|196|53004|11032||
Küsten Tüschau|NI|196|53019|11018||
Küstriner Vorland|BB|218|52562|14573||
Küstriner Vorland Gorgast|BB|218|52568|14552||
Küstriner Vorland Küstrin-Kietz|BB|218|52567|14610||
Küstriner Vorland Manschnow|BB|218|52552|14556||
Kütten|ST|300|51588|12000||
Laaber|BY|275|49067|11886||
Laar|NI|111|52617|6733||
Laasdorf|TH|298|50871|11672||
Laasow|BB|56|51945|14130||
Laasow|BB|247|51713|14088||
Labenz|SH|163|53710|10521||
Labrun|ST|373|51672|12967||
Ladeburg|ST|147|52082|11936||
Lage|NI|111|52467|6967||
Lagendorf|ST|5|52829|10843||
Lahn|NI|79|52817|7617||
Lahnau|HE|178|50583|8567||
Lahntal|HE|207|50862|8698||
Lahr|RP|75|49933|6283||
Lahr|RP|282|50125|7365||
Lahstedt|NI|264|52250|10217||
Laichingen Feldstetten|BW|2|48477|9628||
Laichingen Machtolsheim|BW|2|48494|9743||
Laichingen Suppingen|BW|2|48459|9713||
Lambertsberg|RP|75|50083|6383||
Lambsborn|RP|148|49367|7433||
Lammershagen|SH|167|54283|10450||
Lampaden|RP|340|49650|6700||
Lamsfeld-Groß Liebitz|BB|56|51975|14233||
Lancken-Granitz|MV|355|54366|13633||
Landensberg|BY|117|48434|10524||
Landesbergen Brokeloh|NI|236|52546|9208||
Landesbergen Hahnenberg|NI|236|52531|9123||
Landesbergen Heidhausen|NI|236|52543|9144||
Landesbergen Landesbergen|NI|236|52562|9125||
Landin|BB|126|52664|12535||
Landkern|RP|51|50194|7154||
Landrecht|SH|171|53933|9367||
Landscheide|SH|171|53920|9253||
Langdorf|BY|274|49015|13146||
Langeln|SH|166|53793|9863||
Langen Brütz|MV|193|53658|11547||
Langen Jarchow|MV|193|53758|11654||
Langenapel|ST|5|52818|10964||
Langenbach|RP|175|49494|7328||
Langenbach bei Kirburg|RP|369|50700|7933||
Langendorf|NI|196|53101|11256||
Langeneß|SH|164|54633|8633||
Langenfeld|RP|208|50377|7092||
Langenhagen|MV|193|53578|12029||
Langenhessen|SN|383|50762|12371||
Langenlehsten|SH|163|53501|10741||
Langenleuba-Niederhain|TH|3|50960|12589||
Langensalzwedel|ST|326|52581|11945||
Langenscheid|RP|284|50356|7952||
Langenthal|RP|18|49833|7567||
Langenweißbach|SN|383|50640|12613||
Langenweißbach Grünau|SN|383|50650|12609||
Langenweißbach Langenbach|SN|383|50640|12635||
Langenweißbach Weißbach|SN|383|50629|12594||
Langenwolschendorf|TH|112|50636|11954||
Langerwisch|BB|269|52317|13067||
Langewahl|BB|249|52333|14100||
Langhagen|MV|292|53686|12436||
Langscheid|RP|208|50383|7117||
Langsdorf|MV|355|54079|12722||
Langweiler|RP|31|49783|7183||
Langweiler|RP|175|49667|7517||
Langwieden|RP|148|49383|7500||
Lankau|SH|163|53667|10667||
Lanke|BB|22|52761|13565||
Lansen|MV|209|53600|12758||
Lanz|BB|270|53074|11599||
Lanze|SH|163|53387|10605||
Lapitz|MV|209|53546|13090||
Lascheid|RP|75|50117|6417||
Lasel|RP|75|50117|6467||
Lassahn|MV|193|53604|10953||
Latdorf|ST|305|51809|11800||
Latendorf|SH|170|54000|10067||
Laubach|RP|282|50050|7500||
Laubenheim|RP|18|49917|7900||
Laubsdorf|BB|321|51674|14442||
Laucha|TH|110|50929|10584||
Laudert|RP|282|50077|7604||
Lauenau Feggendorf|NI|306|52284|9388||
Lauenau Lauenau|NI|306|52268|9371||
Lauenförde|NI|142|51659|9387||
Lauenhagen Hülshagen|NI|306|52369|9227||
Lauenhagen Lauenhagen|NI|306|52357|9209||
Laufeld|RP|28|50083|6867||
Laufersweiler|RP|282|49896|7305||
Laumersheim|RP|16|49554|8235||
Lauperath|RP|75|50083|6333||
Laurenburg|RP|284|50332|7911||
Lauschied|RP|18|49733|7617||
Lausnitz bei Neustadt an der Orla|TH|299|50729|11735||
Lausnitz bei Pößneck|TH|299|50667|11500||
Lauta|SN|23|51454|14105||
Lauterach|BW|2|48256|9580||
Lauterbach|BW|297|48233|8350||
Lauterbach|TH|360|51067|10350||
Lautersheim|RP|66|49587|8098||
Lauterstein|BW|114|48710|9865||
Lautert|RP|284|50167|7833||
Lautertal|HE|26|49726|8703||
Lautzenbrücken|RP|369|50674|7964||
Lautzenhausen|RP|282|49933|7267||
Lawitz|BB|249|52107|14642||
Lebehn|MV|354|53371|14328||
Lebendorf|ST|305|51717|11788||
Lebien|ST|373|51721|12937||
Lebrade|SH|167|54217|10417||
Lebus Lebus|BB|218|52424|14533||
Lebus Mallnow|BB|218|52456|14493||
Lebus Schönfließ|BB|218|52421|14474||
Lebus Wulkow|BB|218|52402|14472||
Lebusa|BB|76|51796|13421||
Lederhose|TH|112|50800|11917||
Leeskow|BB|56|52018|14410||
Leetza|ST|373|51887|12818||
Legde/Quitzöbel|BB|270|52911|11978||
Lehe|NI|79|53000|7333||
Lehesten|TH|301|50474|11452||
Lehmrade|SH|163|53594|10750||
Lehnitz|BB|246|52740|13263||
Lehnstedt|TH|364|50933|11433||
Lehsen|MV|193|53488|11025||
Leibchel|BB|56|52029|14078||
Leidenborn|RP|75|50133|6217||
Leienkaul|RP|51|50217|7083||
Leiferde|NI|108|52440|10435||
Leimbach|RP|0|50404|6928||
Leimbach|RP|75|50017|6250||
Leimbach|ST|300|51362|11550||
Leimen|RP|335|49274|7769||
Leinach|BY|380|49862|9805||
Leinatal|TH|110|50862|10633||
Leinefelde|TH|73|51388|10326||
Leiningen|RP|282|50133|7567||
Leinsweiler|RP|334|49183|8019||
Leipe|BB|247|51855|14044||
Leippe-Torno|SN|23|51425|14075||
Leisel|RP|31|49717|7200||
Leislau|ST|42|51084|11745||
Leitzweiler|RP|31|49583|7217||
Leizen|MV|209|53366|12475||
Lelkendorf|MV|292|53843|12732||
Lembruch|NI|62|52533|8350||
Lemgow|NI|196|52917|11333||
Lemnitz|TH|299|50722|11833||
Lengefeld|ST|206|51503|11272||
Lengenbostel|NI|294|53300|9517||
Lengenfeld unterm Stein|TH|347|51217|10217||
Lengfeld|TH|136|50533|10650||
Lenne|NI|142|51894|9683||
Lenterode|TH|73|51333|10067||
Lenting|BY|74|48810|11459||
Leopoldshagen|MV|354|53774|13894||
Leppin|ST|5|52885|11573||
Leps|ST|11|51924|12050||
Lettweiler|RP|18|49733|7733||
Leuben-Schleinitz|SN|210|51152|13333||
Leussow|MV|193|53278|11288||
Leutenthal|TH|364|51050|11367||
Leuterod|RP|369|50496|7819||
Leutersdorf|TH|307|50517|10550||
Levenhagen|MV|354|54089|13269||
Levitzow|MV|292|53838|12583||
Lexgaard|SH|164|54833|8933||
Lexow|MV|209|53435|12502||
Libbesdorf|ST|11|51772|12110||
Lichtenau|BY|12|49278|10687||
Lichtenau|SN|217|50908|12992||
Lichtenborn|RP|75|50117|6300||
Lichtenfels|HE|357|51158|8796||
Lichtenhain/Bergbahn|TH|301|50600|11133||
Lichtenow|BB|218|52480|13911||
Lichtenstein|BW|280|48440|9253||
Lichtenwald|BW|88|48750|9483||
Lichterfeld|BB|76|51598|13778||
Lichterfelde|ST|326|52857|11878||
Liebenscheid|RP|369|50697|8098||
Liebenstein|TH|144|50767|10850||
Liebenthal|BB|246|52913|13461||
Lieblingshof|MV|292|54030|12329||
Liebschützberg|SN|238|51333|13159||
Liebshausen|RP|282|50033|7633||
Liebstedt|TH|364|51050|11400||
Liedersdorf|ST|206|51469|11427||
Lieg|RP|51|50133|7350||
Liepe|BB|22|52862|13970||
Liepe|BB|126|52614|12601||
Liepen|MV|354|53886|13467||
Liepgarten|MV|354|53719|14028||
Lierfeld|RP|75|50133|6367||
Lierschied|RP|284|50167|7750||
Liesenich|RP|51|50083|7283||
Lieskau|BB|76|51617|13809||
Lieskau|BB|321|51568|14527||
Liessow|MV|292|53887|12338||
Liesten|ST|5|52787|11295||
Lieth|SH|161|54156|9061||
Lietzen|BB|218|52470|14340||
Lietzow|BB|126|52615|12830||
Lietzow|MV|355|54482|13507||
Ließem|RP|75|50033|6483||
Limbach|BW|226|49462|9211||
Limbach|RP|18|49733|7550||
Limbach|RP|369|50700|7800||
Limeshain|HE|370|50259|8978||
Lind|RP|0|50500|6933||
Lind|RP|208|50317|7033||
Linda (Elster)|ST|373|51850|13117||
Linda bei Neustadt an der Orla|TH|299|50683|11783||
Linda bei Weida|TH|112|50800|12200||
Linden|HE|107|50537|8650||
Linden|RP|369|50600|7850||
Linden|SH|161|54250|9183||
Lindena|BB|76|51593|13543||
Lindenau|BB|247|51400|13733||
Lindenberg|BB|22|52603|13524||
Lindenberg|BB|270|53038|12129||
Lindenberg|MV|209|53765|13020||
Lindenberg im Allgäu|BY|189|47603|9886||
Lindendorf|BB|218|52490|14428||
Lindendorf Dolgelin|BB|218|52496|14407||
Lindendorf Libbenichen|BB|218|52478|14437||
Lindendorf Neu Mahlisch|BB|218|52480|14390||
Lindendorf Sachsendorf|BB|218|52506|14480||
Lindenkreuz|TH|112|50850|11917||
Lindenschied|RP|282|49900|7400||
Lindern (Oldenburg)|NI|49|52850|7783||
Lindetal|MV|209|53479|13431||
Lindewerra|TH|73|51317|9950||
Lindhorst Lindhorst|NI|306|52358|9284||
Lindhorst Ottensen|NI|306|52368|9299||
Lindhorst Schöttlingen|NI|306|52348|9279||
Lindig|TH|298|50783|11600||
Lindow (Mark)|BB|261|52975|12987||
Lindow (Mark) Hindenberg|BB|261|53033|13000||
Lindow (Mark) Schönberg (Mark)|BB|261|52933|12967||
Lindstedt|ST|5|52592|11531||
Lindthal|BB|76|51658|13780||
Lindtorf|ST|326|52685|11912||
Lingerhahn|RP|282|50094|7565||
Linkenbach|RP|235|50583|7550||
Linsburg|NI|236|52594|9303||
Linsengericht|HE|199|50167|9217||
Linthe|BB|269|52198|12785||
Lippersdorf-Erdmannsdorf|TH|298|50833|11792||
Lippetal|NW|317|51677|8122||
Lipporn|RP|284|50133|7867||
Lipprechterode|TH|237|51458|10554||
Lipten|BB|247|51646|13927||
Lirstal|RP|356|50250|7033||
Lisberg|BY|312|49882|10730||
Listerfehrda|ST|373|51820|12853||
Lobenstein|TH|299|50492|11593||
Lobetal|BB|22|52728|13592||
Lochum|RP|369|50606|7866||
Lockstedt|SH|171|54000|9683||
Lockwisch|MV|239|53834|10870||
Lohbarbek|SH|171|53946|9636||
Lohe-Föhrden|SH|168|54333|9533||
Lohkirchen|BY|221|48317|12450||
Lohme|MV|355|54583|13611||
Lohmen|MV|292|53683|12094||
Lohnsfeld|RP|66|49550|7850||
Lohnweiler|RP|175|49633|7600||
Lohrheim|RP|284|50317|8050||
Loibersdorf bei Großhelfendorf|BY|223|47960|11837||
Loissin|MV|354|54112|13528||
Loit|SH|169|54617|9700||
Loitsche|ST|44|52298|11700||
Loitz|MV|354|53976|13136||
Loitzendorf|BY|328|49085|12656||
Lollschied|RP|284|50256|7869||
Longen|RP|340|49800|6783||
Lonsheim|RP|7|49779|8077||
Looft|SH|171|54029|9524||
Loop|SH|168|54150|9950||
Loose|SH|168|54517|9883||
Lorch|HE|288|50046|7804||
Lorscheid|RP|340|49733|6850||
Losenrade|ST|326|52966|11765||
Lossa|ST|42|51222|11410||
Losse|ST|326|52874|11672||
Lottorf|SH|169|54450|9567||
Luckaitztal|BB|247|51683|14000||
Luckau|NI|196|52928|11049||
Luckenau|ST|42|51090|12082||
Luckenbach|RP|369|50700|7833||
Luckow|MV|354|53707|14160||
Luckow-Petershagen|BB|343|53244|14257||
Luckwitz|MV|193|53521|11154||
Ludorf|MV|209|53378|12668||
Ludwigsau|HE|135|50900|9767||
Ludwigschorgast|BY|174|50126|11560||
Ludwigshöhe|RP|204|49817|8344||
Ludwigswinkel|RP|335|49083|7667||
Lug|BB|247|51630|13930||
Lug|RP|335|49183|7900||
Lugau|BB|76|51611|13598||
Luhden Luhden|NI|306|52231|9097||
Luhden Schermbeck|NI|306|52223|9073||
Luhnstedt|SH|168|54167|9700||
Lumpzig|TH|3|50950|12267||
Lunow-Stolzenhagen|BB|22|52933|14108||
Lunzig|TH|112|50713|12093||
Lupendorf|MV|209|53641|12644||
Luppenau|ST|300|51367|12050||
Luso|ST|11|51956|12128||
Lutheran|MV|193|53458|12001||
Lutherstadt Eisleben|ST|206|51526|11534||
Lutherstadt Wittenberg|ST|373|51874|12606||
Lutter|TH|73|51333|10117||
Lutterbek|SH|167|54400|10283||
Lutzhorn|SH|166|53825|9769||
Lutzingen|BY|63|48650|10550||
Lutzketal|BB|321|51983|14624||
Luxem|RP|208|50333|7100||
Lykershausen|RP|284|50200|7667||
Lärz|MV|209|53293|12747||
Löben|ST|373|51765|13077||
Löberschütz|TH|298|50967|11700||
Löbitz|ST|42|51088|11884||
Löbnitz|MV|355|54295|12719||
Löbnitz|ST|305|51858|11683||
Löbnitz an der Linde|ST|11|51737|11885||
Löcknitz|MV|354|53454|14211||
Lödderitz|ST|305|51884|11954||
Löderburg|ST|305|51876|11540||
Lödla|TH|3|51000|12383||
Löhma|TH|299|50612|11852||
Löllbach|RP|18|49683|7583||
Löpten|BB|56|52147|13685||
Löptin|SH|167|54183|10217||
Lösnich|RP|28|49967|7033||
Lötzbeuren|RP|28|49933|7217||
Löwenberger Land|BB|246|52896|13173||
Löwenstedt|SH|164|54622|9173||
Löwitz|MV|239|53792|11013||
Löwitz|MV|354|53717|13725||
Lübars|ST|147|52168|12124||
Lübberstedt|NI|260|53333|8800||
Lübberstorf|MV|239|53857|11732||
Lübbow|NI|196|52912|11181||
Lübesse|MV|193|53489|11461||
Lüblow|MV|193|53416|11451||
Lübs|MV|354|53726|13882||
Lübs|ST|147|52021|11939||
Lüchow|SH|163|53683|10533||
Lückenburg|RP|28|49733|6967||
Lückstedt|ST|326|52821|11589||
Lüdelsen|ST|5|52686|10941||
Lüdersburg|NI|197|53321|10574||
Lüdersdorf|BB|336|52186|13290||
Lüdersdorf|MV|239|53832|10813||
Lüdersfeld Lüdersfeld|NI|306|52358|9251||
Lüdersfeld Vornhagen|NI|306|52341|9250||
Lüdershagen|MV|355|54304|12609||
Lüerdissen|NI|142|51953|9624||
Lühburg|MV|292|53986|12596||
Lühmannsdorf|MV|354|54009|13636||
Lühsdorf|BB|269|52156|12970||
Lülsfeld|BY|312|49868|10321||
Lünebach|RP|75|50133|6350||
Lüssow|MV|292|53839|12143||
Lüssow|MV|354|53914|13499||
Lüssow|MV|355|54282|13031||
Lütau|SH|163|53433|10550||
Lütetsburg|NI|15|53600|7250||
Lütjenholm|SH|164|54683|9017||
Lütjenwestedt|SH|168|54133|9483||
Lütow|MV|354|54012|13879||
Lüttchendorf|ST|206|51502|11627||
Lüttgenrode|ST|125|51967|10665||
Lüttow|MV|193|53532|10891||
Lütz|RP|51|50167|7350||
Lützelbach|HE|248|49788|9075||
Lützkampen|RP|75|50150|6183||
Maasbüll|SH|169|54777|9524||
Maasdorf|ST|11|51682|11962||
Maasen|NI|62|52692|8884||
Maasholm|SH|169|54683|9983||
Macken|RP|208|50183|7400||
Mackenrode|TH|73|51300|10067||
Mackenrodt|RP|31|49717|7250||
Madlitz-Wilmersdorf|BB|249|52388|14263||
Madlitz-Wilmersdorf Alt Madlitz|BB|249|52383|14283||
Madlitz-Wilmersdorf Falkenberg|BB|249|52381|14239||
Madlitz-Wilmersdorf Wilmersdorf|BB|249|52400|14267||
Magdeburgerforth|ST|147|52229|12192||
Mahlow|BB|336|52360|13410||
Mahlstetten|BW|341|48075|8835||
Mahlwinkel|ST|44|52394|11786||
Mainhausen|HE|250|50013|8990||
Mainz-Kastel|HE|371|50010|8284||
Mainz-Kostheim|HE|371|50005|8313||
Maisborn|RP|282|50082|7581||
Maitzborn|RP|282|49933|7433||
Malberg|RP|75|50050|6583||
Malberg|RP|369|50717|7817||
Malbergweich|RP|75|50055|6554||
Malitschkendorf|BB|76|51694|13330||
Malk Göhren|MV|193|53217|11376||
Malk Göhren Göhren|MV|193|53217|11367||
Malk Göhren Malk|MV|193|53217|11383||
Mallentin|MV|239|53882|11076||
Mallin|MV|209|53537|13138||
Malsburg-Marzell|BW|194|47733|7708||
Malz|BB|246|52803|13292||
Mandel|RP|18|49855|7773||
Mandelbachtal|SL|303|49183|7167||
Mandelshagen|MV|292|54153|12368||
Mandern|RP|340|49600|6767||
Manderscheid|RP|75|50100|6350||
Mangelsdorf|ST|147|52512|12065||
Manhagen|SH|165|54200|10917||
Mankmuß|BB|270|53132|11666||
Mannebach|RP|340|49633|6517||
Mannebach|RP|356|50283|6983||
Mannhausen|ST|44|52417|11224||
Mannstedt|TH|333|51133|11383||
Mannweiler-Cölln|RP|66|49683|7783||
Manubach|RP|204|50033|7750||
Marburg|HE|207|50801|8764||
March|BW|39|48068|7779||
Marienborn|ST|44|52148|11203||
Marienfels|RP|284|50240|7813||
Marienfließ|BB|270|53320|12123||
Marienhagen|NI|137|52037|9687||
Marienhausen|RP|235|50564|7693||
Marienmünster|NW|143|51833|9217||
Marienthal|BB|246|53055|13278||
Marienthal|MV|354|53571|14150||
Marienthal|RP|66|49635|7887||
Marihn|MV|209|53526|12998||
Marisfeld|TH|136|50556|10573||
Mark Landin|BB|343|53111|14092||
Marke|ST|11|51726|12249||
Markee|BB|126|52579|12872||
Marktgölitz|TH|301|50556|11335||
Markvippach|TH|333|51079|11175||
Markwerben|ST|42|51216|11941||
Marl|NI|62|52483|8367||
Marlishausen|TH|144|50822|11017||
Marne|SH|161|53952|9011||
Marnerdeich|SH|161|53950|8983||
Marnitz|MV|193|53317|11930||
Marolterode|TH|347|51233|10683||
Maroth|RP|369|50577|7690||
Marquardt|BB|268|52459|12966||
Marsdorf|SN|68|51163|13767||
Marth|TH|73|51383|10000||
Martinroda|TH|144|50723|10889||
Martinroda|TH|360|50800|10067||
Martinsrieth|ST|206|51441|11244||
Martinstein|RP|18|49800|7533||
Marxzell|BW|149|48867|8450||
Marzhausen|RP|369|50691|7756||
Massen|BB|76|51643|13733||
Massow|MV|209|53315|12422||
Masthorn|RP|75|50150|6300||
Matgendorf|MV|292|53862|12502||
Mattstedt|TH|364|51050|11517||
Matzenbach|RP|175|49500|7467||
Matzerath|RP|75|50150|6383||
Matzlow-Garwitz|MV|193|53448|11704||
Mauchenheim|RP|7|49718|8046||
Mauden|RP|4|50717|8000||
Mauel|RP|75|50067|6400||
Mauschbach|RP|335|49183|7400||
Mayschoß|RP|0|50521|7017||
Mechau|ST|5|52871|11349||
Mechelroda|TH|364|50911|11378||
Mechow|SH|163|53717|10800||
Mechtersen|NI|197|53283|10317||
Meckel|RP|75|49890|6517||
Meckenbach|RP|18|49783|7500||
Meckenbach|RP|31|49617|7100||
Medard|RP|175|49667|7617||
Meddewade|SH|172|53810|10440||
Medelby|SH|169|54812|9173||
Medow|MV|354|53839|13530||
Meerbeck Kuckshagen|NI|306|52336|9130||
Meerbeck Meerbeck|NI|306|52342|9152||
Meerbeck Volksdorf|NI|306|52340|9119||
Meerfeld|RP|28|50094|6756||
Meesiger|MV|209|53815|12917||
Meezen|SH|168|54050|9700||
Megesheim|BY|65|48933|10650||
Meggerdorf|SH|169|54350|9400||
Mehlbek|SH|171|54005|9434||
Mehmels|TH|307|50633|10333||
Mehmke|ST|5|52728|10958||
Mehna|TH|3|50967|12317||
Mehren|RP|4|50683|7500||
Mehrow|BB|22|52571|13616||
Meiersberg|MV|354|53704|13944||
Meilendorf|ST|11|51720|12095||
Meinborn|RP|235|50500|7567||
Meine|NI|108|52385|10539||
Meineweh|ST|42|51077|11987||
Meinhard|HE|366|51217|10067||
Meinheim|BY|365|49033|10817||
Meisburg|RP|356|50117|6683||
Meisdorf|ST|125|51709|11294||
Meißner|HE|366|51200|9933||
Melkof|MV|193|53362|11022||
Mellen|BB|270|53153|11589||
Mellensee|BB|336|52183|13430||
Mellenthin|MV|354|53922|14012||
Mellin|ST|5|52649|10989||
Mellnitz|ST|373|51904|12910||
Melpers|TH|307|50550|10150||
Melz|MV|209|53302|12619||
Memleben|ST|42|51266|11492||
Mendhausen|TH|136|50382|10473||
Mengerschied|RP|282|49917|7500||
Menningen|RP|75|49833|6483||
Menz|ST|147|52119|11764||
Menzendorf|MV|239|53846|11011||
Merkelbach|RP|369|50646|7770||
Merkendorf|TH|112|50690|11972||
Merkers-Kieselbach|TH|360|50817|10118||
Merklingen Widderstall|BW|2|48532|9714||
Merlscheid|RP|75|50133|6350||
Mermuth|RP|282|50167|7483||
Merschbach|RP|28|49800|7000||
Mertendorf|ST|42|51119|11858||
Mertendorf|TH|298|51000|11783||
Mertesheim|RP|16|49572|8136||
Merzdorf|BB|76|51400|13533||
Merzenich|NW|70|50827|6525||
Merzkirchen|RP|340|49583|6483||
Merzweiler|RP|175|49667|7533||
Mescherin|BB|343|53247|14430||
Meseberg|ST|44|52274|11530||
Meseberg|ST|326|52806|11805||
Mesendorf|BB|270|53095|12131||
Mesenich|RP|51|50100|7200||
Messenkamp|NI|306|52260|9380||
Messenkamp Altenhagen II|NI|306|52262|9399||
Messenkamp Messenkamp|NI|306|52259|9394||
Messerich|RP|75|49933|6483||
Mestlin|MV|193|53580|11927||
Metebach|TH|110|50970|10610||
Metelsdorf|MV|239|53854|11433||
Metterich|RP|75|49980|6589||
Mettweiler|RP|31|49583|7317||
Metzels|TH|307|50647|10435||
Metzenhausen|RP|282|49967|7367||
Meura|TH|301|50583|11200||
Meuro|ST|373|51725|12693||
Meusebach|TH|298|50817|11733||
Meuspath|RP|0|50350|6967||
Mewegen|MV|354|53520|14249||
Meyenburg|BB|270|53313|12242||
Meyn|SH|169|54758|9223||
Meßdorf|ST|326|52721|11557||
Michelbach|RP|4|50683|7666||
Michelbach|RP|282|50017|7450||
Micheln|ST|11|51809|11971||
Middelhagen|MV|355|54330|13705||
Midlum|SH|164|54715|8522||
Miellen|RP|284|50333|7667||
Miesitz|TH|299|50733|11833||
Miesterhorst|ST|5|52460|11141||
Milda|TH|298|50856|11464||
Mildenberg|BB|246|53011|13288||
Mildenitz|MV|209|53473|13642||
Millienhagen-Oebelitz|MV|355|54197|12823||
Milow|BB|126|52520|12312||
Milow|MV|193|53192|11541||
Miltern|ST|326|52559|11933||
Miltzow|MV|355|54200|13194||
Milzau|ST|300|51375|11899||
Mindelstetten|BY|74|48850|11650||
Minden|RP|75|49833|6467||
Minderlittgen|RP|28|50017|6833||
Minheim|RP|28|49865|6937||
Minzow|MV|209|53384|12506||
Mirow|MV|209|53275|12815||
Misselberg|RP|284|50307|7769||
Misselwarden|NI|54|53675|8516||
Missen|BB|247|51727|14050||
Mistelbach|BY|24|49913|11513||
Mistorf|MV|292|53884|12144||
Mittelbach bei Chemnitz|SN|48|50794|12786||
Mittelbrunn|RP|148|49367|7550||
Mittelfischbach|RP|284|50254|7961||
Mittelhausen|ST|206|51434|11462||
Mittelnkirchen|NI|323|53542|9623||
Mittelpöllnitz|TH|299|50750|11917||
Mittelreidenbach|RP|31|49726|7442||
Mittelsinn|BY|200|50192|9617||
Mittelstenahe|NI|54|53650|9033||
Mittelstrimmig|RP|51|50083|7283||
Mittelsömmern|TH|347|51200|10817||
Mittenwalde|BB|343|53183|13667||
Mlode|BB|247|51775|13956||
Mochau|ST|373|51931|12680||
Mochow|BB|56|51978|14189||
Modautal|HE|58|49761|8721||
Molau|ST|42|51058|11779||
Mollenstorf|MV|209|53500|13022||
Molmerswende|ST|206|51625|11259||
Molsberg|RP|369|50483|7983||
Moltzow|MV|209|53631|12573||
Molzhain|RP|4|50750|7850||
Monheim am Rhein Baumberg|NW|213|51117|6900||
Monheim am Rhein Monheim|NW|213|51100|6902||
Monreal|RP|208|50300|7167||
Monstab|TH|3|51000|12350||
Monzernheim|RP|7|49721|8228||
Moor-Rolofshagen|MV|239|53910|11138||
Moordiek|SH|171|53914|9653||
Moordorf|SH|171|53902|9616||
Moorenbrunn|BY|241|49398|11174||
Moorgrund|TH|360|50850|10283||
Moorhusen|SH|171|53959|9384||
Moormerland|NI|183|53311|7423||
Moorweg|NI|374|53589|7582||
Moos|BY|59|48752|12961||
Moosburg|BW|29|48083|9600||
Moraas|MV|193|53422|11302||
Morgenitz|MV|354|53925|13971||
Morgenröthe-Rautenkranz|SN|353|50446|12513||
Moritz|ST|11|51996|12027||
Moritzheim|RP|51|50050|7267||
Morl|ST|300|51553|11921||
Morscheid|RP|340|49733|6750||
Morschen|HE|309|51050|9600||
Morschheim|RP|66|49697|8026||
Morshausen|RP|282|50200|7433||
Morsleben|ST|44|52219|11109||
Morungen|ST|206|51517|11232||
Morxdorf|ST|373|51904|12941||
Mosbruch|RP|356|50267|6950||
Moschheim|RP|369|50482|7842||
Moselkern|RP|51|50194|7371||
Mossautal|HE|248|49653|8929||
Motzen|BB|56|52204|13583||
Moxa|TH|299|50650|11633||
Mucheln|SH|167|54250|10433||
Muchow|MV|193|53314|11687||
Mudenbach|RP|369|50667|7733||
Mudershausen|RP|284|50283|8033||
Mulsum|NI|54|53667|8550||
Murchin|MV|354|53907|13742||
Mustin|MV|193|53695|11972||
Mustin|SH|163|53683|10883||
Musweiler|RP|28|50017|6800||
Mutterschied|RP|282|49983|7567||
Muxerath|RP|75|49983|6267||
Mähren|RP|369|50524|7921||
Märkisch Buchholz|BB|56|52110|13765||
Märkisch Linden|BB|261|52929|12708||
Märkisch Luch|BB|126|52588|12617||
Märkisch Luch Barnewitz|BB|126|52567|12617||
Märkisch Luch Buschow|BB|126|52583|12633||
Märkisch Luch Garlitz|BB|126|52567|12567||
Märkisch Luch Möthlow|BB|126|52600|12650||
Märkische Höhe|BB|218|52620|14129||
Märkische Höhe Batzlow|BB|218|52632|14125||
Märkische Höhe Reichenberg|BB|218|52611|14116||
Märkische Höhe Ringenwalde|BB|218|52617|14146||
Möckern|TH|298|50850|11767||
Möhnsen|SH|163|53567|10450||
Möhrenbach|TH|144|50623|10996||
Möllenbeck|MV|193|53287|11737||
Möllenbeck|MV|209|53390|13342||
Möllendorf|ST|206|51572|11410||
Möllensdorf|ST|373|51919|12536||
Möllern|ST|42|51157|11704||
Mölln|MV|209|53590|13085||
Mölschow|MV|354|54077|13832||
Mölsheim|RP|7|49647|8169||
Mönchenhöfe|ST|373|51783|13063||
Mönchpfiffel-Nikolausrieth|TH|176|51383|11367||
Mönkebude|MV|354|53768|13969||
Mönkhagen|SH|172|53900|10550||
Mönkloh|SH|170|53890|9788||
Möntenich|RP|51|50221|7299||
Mörel|SH|168|54117|9733||
Möringen|ST|326|52591|11745||
Mörlen|RP|369|50698|7884||
Mörnsheim|BY|74|48870|11008||
Mörsbach|RP|369|50727|7783||
Mörschbach|RP|282|50017|7617||
Mörschied|RP|31|49788|7304||
Mörsdorf|RP|282|50100|7350||
Mörsdorf|TH|298|50870|11798||
Mörsfeld|RP|66|49750|7933||
Mörstadt|RP|7|49662|8255||
Mösthinsdorf|ST|300|51638|12024||
Möthlitz|BB|126|52476|12390||
Mözen|SH|170|53917|10250||
Mücke|HE|352|50628|9055||
Mückeln|RP|356|50083|6917||
Müden|RP|51|50185|7340||
Müglitztal|SN|332|50912|13817||
Mühbrook|SH|168|54157|10012||
Mühlbeck|ST|11|51639|12381||
Mühlberg|TH|110|50868|10823||
Mühlenbarbek|SH|171|53958|9667||
Mühlenbeck|BB|246|52665|13377||
Mühlenberge|BB|126|52667|12611||
Mühlenfließ|BB|269|52119|12792||
Mühlenrade|SH|163|53600|10483||
Mühlental|SN|353|50452|12482||
Mühlhausen|BY|229|49170|11447||
Mühlhausen/Thüringen|TH|347|51192|10525||
Mühlheim|HE|250|50108|8832||
Mühlheim an der Donau|BW|341|48031|8884||
Mühlpfad|RP|282|50121|7556||
Mühltal|HE|58|49816|8708||
Mülbach|RP|75|49969|6405||
Mülheim|RP|28|49912|7020||
Müllenbach|RP|0|50317|6917||
Müllenbach|RP|51|50222|7066||
Mülsen Mülsen Sankt Jacob|SN|383|50732|12584||
Mülsen Mülsen Sankt Micheln|SN|383|50750|12574||
Mülsen Mülsen Sankt Niclas|SN|383|50718|12605||
Mülsen Niedermülsen|SN|383|50778|12534||
Mülsen Ortmannsdorf|SN|383|50711|12633||
Mülsen Ortmannsdorf, Marienau|SN|383|50721|12642||
Mülsen Ortmannsdorf, Neuschönburg|SN|383|50709|12637||
Mülsen Ortmannsdorf, Ortmannsdorf|SN|383|50706|12620||
Mülsen Stangendorf|SN|383|50761|12566||
Mülsen Thurm|SN|383|50768|12548||
Mülsen Wulm|SN|383|50775|12506||
Mülsen Wulm, Bertelsdorf|SN|383|50771|12510||
Mülsen Wulm, Wulm|SN|383|50779|12502||
Mülverstedt|TH|347|51117|10500||
Münchehofe|BB|56|52147|13834||
Münchehofe|BB|218|52556|14138||
Münchhausen|BB|76|51667|13645||
Münchwald|RP|18|49900|7683||
Münchweiler am Klingbach|RP|334|49150|7967||
Münchweiler an der Rodalb|RP|335|49217|7700||
Mündersbach|RP|369|50606|7734||
Münk|RP|208|50300|7033||
Münster|BY|65|48622|10902||
Münsterappel|RP|66|49733|7883||
Münstertal|BW|39|47850|7783||
Mürlenbach|RP|356|50150|6600||
Mürow|BB|343|53053|14033||
Müsch|RP|0|50383|6833||
Müssen|SH|163|53492|10564||
Mützel|ST|147|52379|12175||
Mützenich|RP|75|50250|6267||
Mützlitz|BB|126|52558|12511||
Nachtsheim|RP|208|50317|7067||
Nack|RP|7|49746|8003||
Nadrensee|MV|354|53332|14350||
Nahetal-Waldau|TH|136|50517|10813||
Nahrstedt|ST|326|52578|11708||
Nannhausen|RP|282|49967|7483||
Nasingen|RP|75|49967|6250||
Nassenfels|BY|74|48800|11226||
Nassenheide|BB|246|52815|13215||
Natendorf|NI|344|53080|10470||
Nattenheim|RP|75|50017|6517||
Nauendorf|TH|364|50894|11181||
Nauheim|HE|113|49951|8463||
Naundorf|BB|76|51737|13440||
Naundorf|TH|3|50978|12267||
Naundorf bei Seyda|ST|373|51933|12883||
Naunheim|RP|208|50250|7317||
Naurath|RP|340|49760|6883||
Naurath (Eifel)|RP|340|49883|6750||
Nausitz|TH|176|51317|11333||
Nausnitz|TH|298|50950|11733||
Nazza|TH|360|51115|10335||
Nebel|SH|164|54651|8354||
Nebelin|BB|270|53109|11723||
Neddemin|MV|209|53652|13279||
Nedlitz|ST|11|52075|12235||
Nedlitz|ST|147|52128|11832||
Neef|RP|51|50100|7133||
Neehausen|ST|206|51524|11704||
Neenstetten|BW|2|48547|10020||
Neetze|NI|197|53265|10621||
Neetzka|MV|209|53530|13506||
Neetzow|MV|354|53881|13408||
Negenborn|NI|142|51883|9567||
Negenharrie|SH|168|54143|10074||
Nehlitz|ST|300|51577|11956||
Nehms|SH|170|54017|10367||
Nehmten|SH|167|54100|10400||
Nehren|RP|51|50083|7200||
Neichen|RP|356|50267|6867||
Neidenbach|RP|75|50100|6550||
Neidenfels|RP|16|49389|8046||
Neidhartshausen|TH|360|50683|10133||
Neitersen|RP|4|50668|7585||
Neiße-Malxetal|BB|321|51643|14630||
Neißeaue|SN|115|51250|14853||
Neißemünde|BB|249|52050|14733||
Neißemünde Breslack|BB|249|52050|14733||
Neißemünde Coschen|BB|249|52017|14733||
Neißemünde Ratzdorf|BB|249|52067|14750||
Neißemünde Wellmitz|BB|249|52067|14717||
Nellingen Aichen|BW|2|48529|9809||
Nellingen Oppingen|BW|2|48542|9829||
Nempitz|ST|300|51292|12147||
Nemsdorf-Göhrendorf|ST|300|51350|11650||
Nenndorf|NI|374|53583|7433||
Neppermin|MV|354|53939|14038||
Nerdin|MV|354|53819|13548||
Nerdlen|RP|356|50233|6867||
Nerenstetten|BW|2|48529|10099||
Neritz|SH|172|53783|10283||
Neroth|RP|356|50196|6747||
Nerzweiler|RP|175|49600|7550||
Nesow|MV|239|53750|11050||
Nettelsee|SH|167|54176|10193||
Nettgau|ST|5|52642|10905||
Netzbach|RP|284|50317|8100||
Netzow|BB|270|52922|12138||
Neu Bartelshagen|MV|355|54344|12862||
Neu Boltenhagen|MV|354|54066|13610||
Neu Duvenstedt|SH|168|54367|9667||
Neu Fahrland|BB|268|52449|13049||
Neu Gaarz|MV|209|53579|12529||
Neu Gülze|MV|193|53380|10788||
Neu Heinde|MV|292|53889|12462||
Neu Kosenow|MV|354|53793|13752||
Neu Käbelich|MV|209|53500|13467||
Neu Königsaue|ST|305|51834|11402||
Neu Poserin|MV|193|53553|12165||
Neu-Bamberg|RP|18|49799|7924||
Neu-Eichenberg|HE|366|51383|9883||
Neu-Seeland|BB|247|51621|14131||
Neubarnim|BB|218|52702|14306||
Neuberg|HE|199|50200|8983||
Neubrunn|TH|307|50500|10467||
Neuburg|MV|239|53945|11588||
Neuburg an der Kammel|BY|117|48303|10361||
Neuching|BY|82|48233|11850||
Neudorf|ST|125|51608|11115||
Neuekrug|ST|5|52774|10802||
Neuenbrook|SH|171|53861|9532||
Neuendeich|SH|166|53683|9617||
Neuendorf|BY|200|50033|9650||
Neuendorf|MV|292|53861|11945||
Neuendorf|RP|75|50283|6467||
Neuendorf|ST|5|52677|11216||
Neuendorf A|MV|354|53730|13836||
Neuendorf B|MV|209|53800|13367||
Neuendorf am Damm|ST|5|52643|11444||
Neuendorf bei Elmshorn|SH|171|53733|9567||
Neuendorf-Sachsenbande|SH|171|53967|9342||
Neuendorf-Sachsenbande Neuendorf bei Wilster|SH|171|53967|9333||
Neuendorf-Sachsenbande Sachsenbande|SH|171|53967|9350||
Neuengönna|TH|298|50983|11650||
Neuengörs|SH|170|53900|10383||
Neuenhagen|BB|218|52837|14053||
Neuenhaus|NI|111|52499|6966||
Neuenhofe|ST|44|52303|11463||
Neuenkirchen|MV|354|53925|13482||
Neuenkirchen|MV|355|54544|13332||
Neuenkirchen|NI|54|53777|8894||
Neuenkirchen|NI|256|52417|7839||
Neuenkirchen|NI|323|53517|9600||
Neuenkirchen|SH|161|54236|8992||
Neuenstein|HE|135|50933|9550||
Neuenweg|BW|194|47796|7827||
Neuerburg|RP|75|50013|6293||
Neuerkirch|RP|282|50017|7483||
Neuermark-Lübars|ST|326|52650|12042||
Neuerstadt|ST|373|51830|13124||
Neufahrn in Niederbayern|BY|181|48735|12193||
Neufeld|SH|161|53900|9017||
Neufelderkoog|SH|161|53900|8967||
Neuferchau|ST|5|52575|11065||
Neufra|BW|316|48248|9183||
Neugattersleben|ST|305|51851|11708||
Neugernsdorf|TH|112|50717|12133||
Neugrimnitz|BB|22|52975|13830||
Neuhardenberg Altfriedland|BB|218|52627|14214||
Neuhardenberg Neuhardenberg|BB|218|52596|14240||
Neuhardenberg Quappendorf|BB|218|52619|14267||
Neuhardenberg Wulkow bei Trebnitz|BB|218|52570|14235||
Neuhaus|NI|197|53286|10928||
Neuhausen|BB|321|51679|14416||
Neuhausen ob Eck|BW|341|47973|8928||
Neuheilenbach|RP|75|50117|6567||
Neuhemsbach|RP|148|49517|7917||
Neuhof|MV|193|53569|10996||
Neuhof|NI|137|51983|10050||
Neuholland|BB|246|52860|13326||
Neuhütten|RP|340|49643|7015||
Neukirchen|SH|165|54324|11014||
Neukirchen (Altmark)|ST|326|52883|11883||
Neukirchen bei Sulzbach-Rosenberg|BY|9|49530|11626||
Neukirchen vorm Wald|BY|263|48683|13383||
Neukirchen-Vluyn|NW|367|51450|6550||
Neukyhna|SN|238|51517|12250||
Neukünkendorf|BB|343|52973|14039||
Neulehe|NI|79|53004|7414||
Neuleiningen|RP|16|49542|8139||
Neulewin Güstebieser Loose|BB|218|52750|14300||
Neulewin Neulewin|BB|218|52717|14283||
Neulewin Neulietzegöricke|BB|218|52767|14250||
Neulingen|BW|81|48967|8700||
Neulingen|ST|5|52864|11571||
Neumark|TH|364|51080|11247||
Neumühle|TH|112|50703|12171||
Neundorf (bei Lobenstein)|TH|299|50433|11600||
Neundorf (bei Schleiz)|TH|299|50600|11767||
Neunheilingen|TH|347|51192|10675||
Neunkirchen|BY|215|49707|9402||
Neunkirchen|RP|28|49750|6950||
Neunkirchen|RP|369|50547|8104||
Neunkirchen am Potzberg|RP|175|49500|7483||
Neunkirchen-Seelscheid|NW|287|50867|7325||
Neupetershain|BB|247|51608|14165||
Neuplatendorf|ST|125|51697|11352||
Neuried|BW|255|48450|7825||
Neurochlitz|BB|343|53280|14407||
Neuschoo|NI|374|53572|7508||
Neusiß|TH|144|50750|10883||
Neustadt|TH|73|51467|10467||
Neustadt (Dosse)|BB|261|52853|12449||
Neustadt (Westerwald)|RP|369|50633|8033||
Neustadt (Wied)|RP|235|50621|7432||
Neustadt am Kulm|BY|233|49817|11833||
Neustadt/Harz|TH|237|51567|10833||
Neustetten|BW|342|48483|8883||
Neusäß|BY|14|48392|10833||
Neutrebbin Altbarnim|BB|218|52686|14281||
Neutrebbin Alttrebbin|BB|218|52691|14248||
Neutrebbin Neutrebbin|BB|218|52667|14233||
Neutz-Lettewitz|ST|300|51600|11883||
Neuwallmoden|NI|109|52017|10267||
Neuzelle Bahro|BB|249|52050|14567||
Neuzelle Bomsdorf|BB|249|52033|14650||
Neuzelle Göhlen|BB|249|52050|14583||
Neuzelle Henzendorf|BB|249|52050|14517||
Neuzelle Kobbeln|BB|249|52100|14650||
Neuzelle Möbiskruge|BB|249|52100|14600||
Neuzelle Neuzelle|BB|249|52083|14633||
Neuzelle Ossendorf|BB|249|52067|14567||
Neuzelle Schwerzko|BB|249|52067|14617||
Neuzelle Steinsdorf|BB|249|52033|14667||
Neuzelle Streichwitz|BB|249|52067|14650||
Neuzelle Treppeln|BB|249|52067|14533||
Neversdorf|SH|170|53867|10283||
Nexdorf|BB|76|51637|13372||
Ney|RP|282|50183|7533||
Niddatal|HE|370|50283|8833||
Niebendorf-Heinsdorf|BB|336|51933|13333||
Nieblum|SH|164|54692|8491||
Nieby|SH|169|54767|9933||
Nieden|MV|354|53440|13922||
Nieder Kostenz|RP|282|49950|7367||
Nieder-Hilbersheim|RP|204|49913|8042||
Nieder-Wiesen|RP|7|49733|7983||
Niederahr|RP|369|50492|7861||
Niederalben|RP|175|49600|7467||
Niederbachheim|RP|284|50248|7766||
Niederbrombach|RP|31|49683|7250||
Niederburg|RP|282|50117|7700||
Niederbösa|TH|176|51267|11000||
Niederer Fläming|BB|336|51902|13209||
Niederfinow|BB|22|52834|13928||
Niedergebra|TH|237|51423|10600||
Niedergeckler|RP|75|49967|6300||
Niederhambach|RP|31|49683|7200||
Niederhausen|RP|18|49800|7783||
Niederhausen an der Appel|RP|66|49750|7900||
Niederheimbach|RP|204|50033|7817||
Niederhofen|RP|235|50567|7600||
Niederhorbach|RP|334|49115|8034||
Niederhosenbach|RP|31|49800|7367||
Niederirsen|RP|4|50750|7600||
Niederkumbd|RP|282|50017|7533||
Niederlauch|RP|75|50167|6433||
Niederlehme|BB|56|52317|13650||
Niedermoschel|RP|66|49733|7800||
Niederotterbach|RP|334|49060|8046||
Niederpierscheid|RP|75|50083|6367||
Niederraden|RP|75|49983|6317||
Niederreißen|TH|364|51099|11411||
Niederroßbach|RP|369|50588|8084||
Niederröblingen|ST|206|51426|11338||
Niedersayn|RP|369|50530|7832||
Niederscheidweiler|RP|28|50067|6950||
Niederschlettenbach|RP|335|49083|7850||
Niedersohren|RP|282|49933|7333||
Niederstadtfeld|RP|356|50160|6760||
Niederstaufenbach|RP|175|49533|7517||
Niederstedem|RP|75|49933|6500||
Niedersteinebach|RP|4|50600|7507||
Niedert|RP|282|50133|7533||
Niedertiefenbach|RP|284|50255|7897||
Niedertrebra|TH|364|51070|11584||
Niederwallmenach|RP|284|50167|7817||
Niederwambach|RP|235|50633|7600||
Niederweiler|RP|75|50033|6450||
Niederweiler|RP|282|49900|7283||
Niederweis|RP|75|49870|6467||
Niederwörresbach|RP|31|49767|7333||
Niederwürschnitz|SN|86|50725|12750||
Niederöfflingen|RP|28|50067|6883||
Niedling|BY|338|47943|12631||
Niefernheim-Zellertal|RP|66|49643|8149||
Niegripp|ST|147|52263|11759||
Niehl|RP|75|49958|6355||
Nielebock|ST|147|52436|12069||
Niemetal|NI|116|51500|9717||
Nienborstel|SH|168|54133|9617||
Nienburg (Weser)|NI|236|52649|9236||
Nienburg (Weser) Erichshagen|NI|236|52664|9245||
Nienburg (Weser) Holtorf|NI|236|52676|9227||
Nienburg (Weser) Langendamm|NI|236|52617|9260||
Nienburg (Weser) Nienburg (Weser)|NI|236|52654|9222||
Nienbüttel|SH|171|54030|9414||
Niendorf|MV|239|53809|10894||
Niendorf|SH|163|53703|10626||
Niendorf an der Rögnitz|MV|193|53233|11267||
Niendorf an der Stecknitz|SH|163|53586|10609||
Nienhagen|NI|46|52557|10102||
Nienhagen|ST|125|51950|11164||
Nienstedt|ST|206|51442|11398||
Nienstädt Liekwegen|NI|306|52285|9170||
Nienstädt Nienstädt|NI|306|52293|9167||
Nienwohld|SH|172|53787|10194||
Niersbach|RP|28|49940|6741||
Niesgrau|SH|169|54750|9817||
Nieste|HE|150|51317|9667||
Niestetal|HE|150|51308|9567||
Nievern|RP|284|50333|7683||
Nimritz|TH|299|50700|11650||
Nimshuscheid|RP|75|50100|6483||
Nimsreuland|RP|75|50133|6450||
Nindorf|SH|168|54133|9700||
Nirmsdorf|TH|364|51094|11470||
Nister-Möhrendorf|RP|369|50667|8083||
Nisterau|RP|369|50667|7983||
Nisterberg|RP|4|50683|7983||
Nistertal|RP|369|50633|7900||
Nitz|RP|356|50333|7017||
Nitzahn|BB|126|52467|12361||
Nochern|RP|284|50167|7717||
Noer|SH|168|54467|10000||
Nohen|RP|31|49633|7250||
Nohn|RP|356|50333|6783||
Nohra|TH|237|51479|10721||
Nomborn|RP|369|50433|7917||
Nonnewitz|ST|42|51091|12124||
Norath|RP|282|50133|7583||
Norddeich|SH|161|54217|8900||
Norddorf|SH|164|54680|8333||
Norden Bargebur|NI|15|53593|7223||
Norden Leybuchtpolder|NI|15|53515|7144||
Norden Neuwesteel|NI|15|53542|7166||
Norden Norddeich|NI|15|53617|7161||
Norden Norden|NI|15|53592|7213||
Norden Ostermarsch|NI|15|53643|7226||
Norden Süderneuland I|NI|15|53581|7215||
Norden Süderneuland II|NI|15|53559|7250||
Norden Tidofeld|NI|15|53595|7232||
Norden Westermarsch I|NI|15|53570|7138||
Norden Westermarsch II|NI|15|53591|7132||
Norderbrarup|SH|169|54654|9769||
Norderfriedrichskoog|SH|164|54404|8897||
Norderheistedt|SH|161|54250|9150||
Nordermeldorf|SH|161|54117|9017||
Norderstapel|SH|169|54360|9241||
Norderwöhrden|SH|161|54200|9017||
Nordgermersleben|ST|44|52211|11337||
Nordhackstedt|SH|169|54733|9167||
Nordheim|TH|307|50453|10402||
Nordheim vor der Rhön|BY|290|50478|10184||
Nordhofen|RP|369|50517|7750||
Nordsehl|NI|306|52350|9183||
Nordstrand|SH|164|54497|8887||
Nordwestuckermark|BB|343|53270|13605||
Norken|RP|369|50673|7898||
Norstedt|SH|164|54583|9133||
Nortorf|SH|171|53917|9317||
Nossendorf|MV|209|53962|12959||
Nossentiner Hütte|MV|209|53534|12424||
Nothweiler|RP|335|49067|7800||
Nottfeld|SH|169|54617|9767||
Nottleben|TH|110|50967|10850||
Nudow|BB|269|52328|13165||
Nunsdorf|BB|336|52229|13315||
Nusbaum|RP|75|49917|6350||
Nusplingen|BW|381|48133|8892||
Nustrow|MV|292|54016|12599||
Nutha|ST|11|51963|12012||
Nuthe-Urstromtal|BB|336|52112|13215||
Nutteln|SH|171|53988|9387||
Nußbach|RP|175|49633|7700||
Nußbaum|RP|18|49800|7617||
Nächst Neuendorf|BB|336|52233|13417||
Nöda|TH|333|51067|11017||
Nübel|SH|169|54567|9583||
Nünschweiler|RP|335|49224|7507||
Nürburg|RP|0|50333|6950||
Nüsttal|HE|100|50633|9850||
Ober Kostenz|RP|282|49950|7350||
Ober-Hilbersheim|RP|204|49900|8029||
Oberahr|RP|369|50500|7867||
Oberalben|RP|175|49583|7400||
Oberarnbach|RP|148|49383|7583||
Oberau|BY|103|47560|11139||
Oberaurach|BY|127|49927|10633||
Oberbachheim|RP|284|50246|7748||
Oberbarnim|BB|218|52594|14036||
Oberbarnim Bollersdorf|BB|218|52586|14078||
Oberbarnim Bollersdorf, Bollersdorf|BB|218|52582|14053||
Oberbarnim Bollersdorf, Pritzhagen|BB|218|52590|14104||
Oberbarnim Grunow|BB|218|52603|14032||
Oberbarnim Grunow, Ernsthof|BB|218|52600|14026||
Oberbarnim Grunow, Grunow|BB|218|52606|14038||
Oberbarnim Klosterdorf|BB|218|52591|13957||
Oberbettingen|RP|356|50283|6633||
Oberbillig|RP|340|49709|6507||
Oberbodnitz|TH|298|50800|11667||
Oberbrombach|RP|31|49700|7267||
Oberbösa|TH|176|51289|11017||
Obercunnersdorf|SN|115|51031|14672||
Oberdiebach|RP|204|50033|7783||
Oberdolling|BY|74|48829|11593||
Oberdreis|RP|235|50626|7666||
Oberdürenbach|RP|0|50467|7167||
Oberehe-Stroheich|RP|356|50283|6767||
Oberellen|TH|360|50949|10185||
Oberelz|RP|356|50267|7050||
Obererbach|RP|4|50725|7658||
Obererbach|RP|369|50450|7967||
Oberfischbach|RP|284|50249|7955||
Obergebra|TH|237|51414|10580||
Obergeckler|RP|75|49967|6300||
Obergröningen|BW|258|48894|9909||
Oberhaid|BY|21|49932|10815||
Oberhaid|RP|369|50517|7717||
Oberhain|TH|301|50633|11133||
Oberhambach|RP|31|49683|7167||
Oberhausen|RP|18|49809|7450||
Oberhausen|RP|334|49097|8058||
Oberhausen an der Appel|RP|66|49717|7867||
Oberhausen an der Nahe|RP|18|49800|7750||
Oberheimbach|RP|204|50017|7783||
Oberheldrungen|TH|176|51283|11250||
Oberhonnefeld-Gierend|RP|235|50556|7522||
Oberhosenbach|RP|31|49817|7333||
Oberickelsheim|BY|232|49600|10133||
Oberirsen|RP|4|50717|7583||
Oberkail|RP|75|50033|6683||
Oberkatz|TH|307|50600|10233||
Oberkirn|RP|31|49883|7367||
Oberkrämer|BB|246|52583|13317||
Oberlahr|RP|4|50623|7517||
Oberland am Rennsteig|TH|319|50450|11225||
Oberlangen|NI|79|52850|7267||
Oberlascheid|RP|75|50250|6300||
Oberlauch|RP|75|50167|6417||
Obermaiselstein|BY|243|47450|10233||
Obernau|RP|4|50667|7567||
Oberndorf|RP|66|49717|7817||
Oberneisen|RP|284|50326|8077||
Oberneukirchen|BY|221|48183|12517||
Obernhof|RP|284|50317|7850||
Obernholz|NI|108|52766|10597||
Obernkirchen Gelldorf|NI|306|52284|9119||
Obernkirchen Krainhagen|NI|306|52250|9122||
Obernkirchen Obernkirchen|NI|306|52259|9144||
Obernkirchen Röhrkasten|NI|306|52256|9116||
Obernkirchen Vehlen|NI|306|52273|9103||
Oberoppurg|TH|299|50700|11683||
Oberpierscheid|RP|75|50067|6367||
Oberraden|RP|235|50550|7533||
Oberreidenbach|RP|31|49707|7461||
Oberreißen|TH|364|51087|11413||
Oberrod|RP|369|50585|8127||
Oberroth|BY|227|48176|10189||
Oberroßbach|RP|369|50654|8040||
Oberscheidweiler|RP|28|50083|6933||
Oberschlettenbach|RP|334|49146|7872||
Oberschönau|TH|307|50717|10617||
Oberschönegg|BY|348|48108|10298||
Obersdorf|ST|206|51521|11326||
Obersimten|RP|335|49167|7583||
Oberstadt|TH|136|50555|10598||
Oberstadtfeld|RP|356|50176|6769||
Oberstaufenbach|RP|175|49516|7510||
Oberstedem|RP|75|49933|6517||
Obersteinebach|RP|4|50583|7483||
Oberstreit|RP|18|49800|7700||
Obersulm|BW|131|49136|9377||
Obersülzen|RP|16|49568|8211||
Obertiefenbach|RP|284|50242|7890||
Obertrebra|TH|364|51063|11569||
Oberuckersee|BB|343|53212|13888||
Oberwallmenach|RP|284|50167|7833||
Oberwambach|RP|4|50667|7650||
Oberweid|TH|307|50590|10064||
Oberweiler|RP|75|50050|6450||
Oberweiler im Tal|RP|175|49583|7550||
Oberweiler-Tiefenbach|RP|175|49600|7617||
Oberweis|RP|75|49967|6417||
Oberweser|HE|150|51583|9567||
Oberwies|RP|284|50289|7781||
Oberwiesen|RP|66|49700|7967||
Oberwiesenthal|SN|86|50417|12983||
Oberwörresbach|RP|31|49783|7317||
Oberöfflingen|RP|28|50067|6867||
Ochtersum|NI|374|53607|7516||
Ochtersum Ostochtersum|NI|374|53605|7524||
Ochtersum Westochtersum|NI|374|53609|7509||
Ochtmersleben|ST|44|52158|11409||
Ockfen|RP|340|49617|6583||
Ockholm|SH|164|54667|8833||
Odderade|SH|161|54139|9194||
Odenbach|RP|175|49683|7650||
Oderaue|BB|218|52777|14204||
Oderaue Altreetz|BB|218|52767|14167||
Oderaue Mädewitz|BB|218|52746|14336||
Oderaue Mädewitz, Altmädewitz|BB|218|52751|14331||
Oderaue Mädewitz, Neumädewitz|BB|218|52740|14340||
Oderaue Neuküstrinchen|BB|218|52800|14167||
Oderaue Neureetz|BB|218|52783|14150||
Oderaue Neurüdnitz|BB|218|52800|14183||
Oderaue Wustrow|BB|218|52762|14211||
Oderaue Wustrow, Neu-Wustrow|BB|218|52764|14203||
Oderaue Wustrow, Wustrow|BB|218|52760|14219||
Oderaue Zäckericker Loose|BB|218|52783|14217||
Oderin|BB|56|52075|13725||
Oderwitz|SN|115|50958|14708||
Odisheim|NI|54|53696|8943||
Oebles-Schlechtewitz|ST|300|51256|12063||
Oechlitz|ST|300|51333|11767||
Oechsen|TH|360|50745|10063||
Oelsberg|RP|284|50199|7837||
Oepfershausen|TH|307|50641|10241||
Oering|SH|172|53833|10150||
Oersberg|SH|169|54667|9850||
Oersdorf|SH|170|53839|9991||
Oeschebüttel|SH|171|53989|9721||
Oesterdeichstrich|SH|161|54150|8883||
Oesterwurth|SH|161|54217|8983||
Oestrich-Winkel|HE|288|50000|8000||
Oettern|TH|364|50922|11358||
Oettersdorf|TH|299|50600|11817||
Oetzen|NI|344|53019|10676||
Oevenum|SH|164|54710|8532||
Offenbüttel|SH|161|54170|9355||
Offenheim|RP|7|49726|8030||
Oggelshausen|BW|29|48067|9650||
Ogrosen|BB|247|51713|14042||
Ohlenhard|RP|0|50450|6767||
Ohlweiler|RP|282|49967|7500||
Ohmbach|RP|175|49450|7350||
Ohne|NI|111|52267|7283||
Ohrdruf|TH|110|50829|10734||
Ohrenbach|BY|12|49471|10210||
Ohrsleben|ST|44|52092|10988||
Ohrum|NI|375|52121|10563||
Olbersleben|TH|333|51150|11333||
Oldenborstel|SH|171|54067|9517||
Oldenbüttel|SH|168|54167|9450||
Oldenhütten|SH|168|54150|9733||
Oldersbek|SH|164|54447|9169||
Olderup|SH|164|54533|9117||
Oldsum|SH|164|54731|8445||
Ollendorf|TH|333|51033|11183||
Ollmuth|RP|340|49667|6717||
Olmscheid|RP|75|50067|6217||
Olsdorf|RP|75|49954|6382||
Olzheim|RP|75|50272|6455||
Onsdorf|RP|340|49650|6483||
Oppelhain|BB|76|51555|13594||
Oppershausen|TH|347|51133|10450||
Oppertshausen|RP|282|49950|7467||
Orbis|RP|66|49700|8000||
Orfgen|RP|4|50667|7533||
Orlenbach|RP|75|50167|6383||
Ormont|RP|356|50326|6442||
Orsfeld|RP|75|50033|6617||
Ortwig|BB|218|52704|14356||
Ostenfeld|SH|168|54316|9781||
Oster-Ohrstedt|SH|164|54515|9222||
Osterberg|BY|227|48150|10167||
Osterbruch|NI|54|53778|8941||
Osterby|SH|168|54450|9750||
Osterby|SH|169|54800|9217||
Ostereistedt|NI|294|53300|9167||
Osterhever|SH|164|54386|8766||
Osterhorn|SH|166|53867|9700||
Osterode|ST|125|52033|10669||
Osterode am Harz|NI|116|51727|10251||
Osterrade|SH|161|54200|9350||
Osterstedt|SH|168|54108|9574||
Osterwald|NI|111|52533|7000||
Osterwohle|ST|5|52836|11008||
Osterzell|BY|259|47883|10750||
Osthausen-Wülfershausen|TH|144|50850|11083||
Ostingersleben|ST|44|52211|11170||
Ostramondra|TH|333|51200|11333||
Ostrau|SN|217|51200|13167||
Ostrau|ST|300|51616|12011||
Ostrohe|SH|161|54216|9125||
Ottenbüttel|SH|171|53971|9504||
Ottendorf|SH|168|54341|10049||
Ottendorf|TH|298|50828|11825||
Ottenhöfen im Schwarzwald|BW|255|48567|8150||
Ottersheim|RP|66|49626|8109||
Otterskirchen|BY|263|48617|13217||
Otting|BY|65|48872|10800||
Ottstedt am Berge|TH|364|51018|11215||
Otzberg|HE|58|49826|8922||
Otzweiler|RP|18|49717|7517||
Ovelgünne|ST|44|52145|11272||
Oybin|SN|115|50850|14750||
Oßmannstedt|TH|364|51017|11433||
Paaren im Glien|BB|126|52654|12988||
Pabstorf|ST|125|52030|10959||
Packebusch|ST|5|52756|11503||
Padingbüttel|NI|54|53700|8533||
Pahlsdorf|BB|76|51719|13649||
Paitzdorf|TH|112|50850|12217||
Pampow|MV|193|53568|11358||
Pampow|MV|354|53535|14290||
Pansdorf, Holstein|SH|165|53986|10708||
Pansfelde|ST|125|51659|11279||
Pantelitz|MV|355|54301|12969||
Panten|SH|163|53667|10617||
Pantenburg|RP|28|50083|6833||
Panzweiler|RP|51|50017|7300||
Papendorf|MV|354|53496|13947||
Papenhagen|MV|355|54147|12981||
Papenhusen|MV|239|53859|11049||
Paplitz|ST|147|52275|12236||
Parchau|ST|147|52322|11882||
Parchen|ST|147|52353|12084||
Parchtitz|MV|355|54438|13399||
Parsdorf|BY|72|48142|11788||
Parsteinsee|BB|22|52933|14050||
Parthenstein|SN|184|51257|12640||
Parum|MV|193|53547|11190||
Paschel|RP|340|49633|6683||
Paska|TH|299|50620|11629||
Passade|SH|167|54367|10317||
Passee|MV|239|53956|11770||
Passow|BB|343|53143|14114||
Passow|MV|193|53507|12053||
Patersberg|RP|284|50150|7733||
Patzig|MV|355|54465|13396||
Pausin|BB|126|52639|13042||
Peckfitz|ST|5|52509|11180||
Peenemünde|MV|354|54136|13772||
Peffingen|RP|75|49900|6400||
Pegestorf|NI|142|51928|9497||
Peissen|SH|171|54026|9608||
Pelsin|MV|354|53812|13678||
Penkow|MV|209|53463|12481||
Pennewitz|TH|144|50659|11054||
Pentenried|BY|324|48100|11400||
Penzin|MV|292|53915|11926||
Pepelow|MV|292|54038|11592||
Perasdorf|BY|328|48950|12800||
Perl|SL|212|49472|6381||
Perlin|MV|239|53586|11176||
Perscheid|RP|282|50067|7700||
Perwenitz|BB|126|52658|13012||
Peseckendorf|ST|44|52025|11322||
Pessin|BB|126|52642|12667||
Petersberg|HE|100|50562|9713||
Petersberg|RP|335|49233|7567||
Petersberg|ST|300|51596|11953||
Petersberg|TH|298|50983|11833||
Petersdorf|MV|209|53481|13514||
Petersdorf|TH|237|51530|10826||
Peterslahr|RP|4|50617|7467||
Petersroda|ST|11|51570|12289||
Peterswald-Löffelscheid|RP|51|50000|7300||
Petriroda|TH|110|50867|10700||
Pettendorf|BY|275|49061|12008||
Petznick|BB|343|53162|13625||
Peuschen|TH|299|50659|11645||
Pfaffenhofen an der Glonn|BY|55|48296|11163||
Pfaffroda|SN|86|50700|13350||
Pfaffschwende|TH|73|51250|10100||
Pfalzfeld|RP|282|50112|7578||
Pferdingsleben|TH|110|50967|10817||
Pfiffelbach|TH|364|51061|11442||
Pfinztal|BW|149|49004|8521||
Pflückuff|SN|238|51510|13013||
Pfreimd Hohentreswitz|BY|310|49498|12258||
Pfreimd Pamsendorf|BY|310|49494|12272||
Pfreimd Pfreimd|BY|310|49493|12183||
Pfreimd Untersteinbach|BY|310|49488|12167||
Pfreimd Weihern|BY|310|49525|12208||
Pförring|BY|74|48808|11690||
Philadelphia|BB|249|52251|13895||
Philippsheim|RP|75|49950|6633||
Philippsreut|BY|98|48867|13683||
Philippsthal|BB|269|52334|13141||
Picher|MV|193|53348|11347||
Pickließem|RP|75|49992|6646||
Piesau|TH|319|50517|11217||
Piethen|ST|11|51673|11931||
Pietzpuhl|ST|147|52210|11850||
Pillig|RP|208|50239|7312||
Pillingsdorf|TH|299|50780|11794||
Pingelshagen|MV|239|53683|11335||
Pinnow|BB|343|53062|14086||
Pinnow-Heideland|BB|321|51983|14533||
Pintesfeld|RP|75|50117|6367||
Pirow|BB|270|53217|11900||
Pischertshofen|BY|101|48283|11167||
Piskaborn|ST|206|51584|11367||
Pittenbach|RP|75|50183|6350||
Plaaz|MV|292|53843|12343||
Planebruch|BB|269|52254|12688||
Planetal|BB|269|52117|12677||
Plankenfels|BY|24|49883|11333||
Plascheid|RP|75|50033|6283||
Platten|RP|28|49952|6953||
Plattkow|BB|56|52106|14018||
Plauerhagen|MV|193|53497|12209||
Plech|BY|24|49652|11469||
Pleckhausen|RP|4|50595|7542||
Plein|RP|28|50033|6867||
Pleisweiler-Oberhofen|RP|334|49118|8008||
Pleitersheim|RP|18|49833|7950||
Pleizenhausen|RP|282|50017|7567||
Pleißa|SN|383|50836|12766||
Pleß|BY|348|48100|10150||
Plodda|ST|11|51658|12447||
Plossig|ST|373|51697|12952||
Plothen|TH|299|50633|11767||
Plötz|MV|354|53873|13292||
Plötz|ST|300|51638|11949||
Plöwen|MV|354|53464|14265||
Plößberg|BY|337|49784|12310||
Plüschow|MV|239|53836|11269||
Plütscheid|RP|75|50083|6417||
Pobzig|ST|305|51826|11846||
Pogeez|SH|163|53751|10729||
Poggelow|MV|292|53907|12609||
Poggensee|SH|163|53650|10583||
Pohl|RP|284|50250|7867||
Pohle|NI|306|52266|9344||
Pohlheim|HE|107|50517|8700||
Pohnsdorf|SH|167|54240|10249||
Pokrent|MV|239|53649|11146||
Polenzko|ST|11|52011|12254||
Poley|ST|305|51776|11821||
Pollenfeld|BY|74|48950|11200||
Pollitz|ST|326|52969|11624||
Polz|MV|193|53121|11357||
Polzow|MV|354|53500|14059||
Pommerby|SH|169|54767|9950||
Pommern|RP|51|50167|7283||
Pomster|RP|0|50354|6843||
Ponnsdorf|BB|76|51667|13683||
Poppenbüll|SH|164|54361|8761||
Poppendorf|MV|292|54136|12305||
Poserna|ST|42|51214|12082||
Posterstein|TH|3|50867|12267||
Postfeld|SH|167|54210|10213||
Postlow|MV|354|53835|13575||
Pottiga|TH|299|50415|11740||
Potzbach|RP|66|49540|7822||
Potzehne|ST|5|52445|11338||
Poxdorf|BY|91|49663|11071||
Poxdorf|TH|298|50967|11750||
Poyenberg|SH|171|54033|9700||
Pragsdorf|MV|209|53539|13395||
Prasdorf|SH|167|54383|10300||
Prath|RP|284|50183|7683||
Prebberede|MV|292|53909|12488||
Preischeid|RP|75|50033|6150||
Preist|RP|75|49907|6632||
Prem|BY|362|47683|10800||
Premsendorf|ST|373|51754|13129||
Prenden|BB|22|52792|13549||
Prerow|MV|355|54433|12583||
Pretschen|BB|56|52090|13993||
Pretzien|ST|305|52045|11827||
Pretzsch|ST|42|51094|11946||
Preußlitz|ST|305|51733|11811||
Prezelle|NI|196|52967|11400||
Priborn|MV|209|53306|12656||
Priepert|MV|209|53218|13037||
Prieros|BB|56|52224|13771||
Priesitz|ST|373|51702|12824||
Prießen|BB|76|51661|13430||
Prießnitz|ST|42|51095|11779||
Prinzenmoor|SH|168|54217|9450||
Prinzhöfte|NI|252|52950|8567||
Pripsleben|MV|209|53716|13186||
Prisannewitz|MV|292|53986|12219||
Prislich|MV|193|53272|11622||
Pritzier|MV|193|53379|11078||
Profen|ST|42|51126|12217||
Pronsfeld|RP|75|50160|6340||
Proschim|BB|321|51551|14188||
Prosigk|ST|11|51700|12055||
Proßmarke|BB|76|51741|13491||
Pruchten|MV|355|54378|12674||
Prödel|ST|147|52038|11918||
Prösen|BB|76|51415|13550||
Pröttlin|BB|270|53197|11578||
Prötzel Harnekop|BB|218|52684|14014||
Prötzel Prädikow|BB|218|52616|14018||
Prötzel Prötzel|BB|218|52639|13990||
Prötzel Sternebeck|BB|218|52675|13994||
Prümzurlay|RP|75|49867|6433||
Prüzen|MV|292|53755|12034||
Puchow|MV|209|53535|13068||
Pudagla|MV|354|53969|14067||
Pulow|MV|354|53955|13792||
Puls|SH|171|54083|9517||
Pulsnitz|SN|23|51183|14014||
Purzien|ST|373|51765|13023||
Putgarten|MV|355|54674|13418||
Putzar|MV|354|53716|13656||
Pätow|MV|193|53400|11138||
Pätz|BB|56|52225|13659||
Päwesin|BB|269|52517|12717||
Pödelist|ST|42|51208|11833||
Pöhl|SN|353|50550|12183||
Pölchow|MV|292|54017|12100||
Pölich|RP|340|49800|6850||
Pölitz|MV|292|53839|12426||
Pölsfeld|ST|206|51527|11344||
Pömmelte|ST|305|51994|11836||
Pörmitz|TH|299|50617|11817||
Pöschendorf|SH|171|54037|9488||
Pösing|BY|47|49233|12550||
Pötenitz|MV|239|53949|10924||
Püggen|ST|5|52733|11060||
Pünderich|RP|51|50040|7128||
Quarnstedt|SH|171|53955|9787||
Quaschwitz|TH|299|50683|11700||
Queienfeld|TH|307|50450|10456||
Quendorf|NI|111|52333|7183||
Quenstedt|ST|206|51696|11456||
Querenhorst|NI|132|52333|10967||
Quernheim|NI|62|52467|8400||
Querstedt|ST|326|52601|11663||
Questenberg|ST|206|51494|11120||
Quetzdölsdorf|ST|11|51587|12133||
Quickborn|SH|161|54011|9209||
Quiddelbach|RP|0|50350|6933||
Quirla|TH|298|50867|11767||
Quirnbach|RP|175|49475|7420||
Quirnbach|RP|369|50521|7797||
Quirnheim|RP|16|49584|8126||
Quitzerow|MV|209|53927|13113||
Raa-Besenbek|SH|166|53748|9594||
Rabel|SH|169|54700|9950||
Rabenholz|SH|169|54717|9900||
Rabenkirchen-Faulück|SH|169|54633|9850||
Rabenstein/Fläming|BB|269|52033|12631||
Rackith|ST|373|51804|12686||
Racksen|RP|4|50733|7700||
Raddusch|BB|247|51818|14040||
Rade|SH|171|54001|9742||
Rade bei Hohenwestedt|SH|168|54100|9717||
Rade bei Rendsburg|SH|168|54333|9750||
Radegast|MV|292|53966|11853||
Radekow|BB|343|53300|14353||
Rademin|ST|5|52796|11335||
Radisleben|ST|125|51739|11291||
Raduhn|MV|193|53481|11684||
Ragow|BB|56|52287|13544||
Ragow|BB|247|51888|13902||
Ragow-Merz|BB|249|52200|14325||
Ragow-Merz Merz|BB|249|52200|14300||
Ragow-Merz Ragow|BB|249|52200|14350||
Ragösen|ST|373|51981|12296||
Rahnsdorf|ST|373|51946|12785||
Raich|BW|194|47750|7797||
Rainau|BW|258|48933|10150||
Rakow|MV|292|54039|11620||
Ralbitz-Rosenthal|SN|23|51292|14242||
Ralswiek|MV|355|54472|13448||
Ramhusen|SH|161|53950|9083||
Ramin|MV|354|53413|14289||
Rammingen|BY|348|48067|10583||
Ramsla|TH|364|51050|11283||
Ramstedt|SH|164|54400|9167||
Randowtal|BB|343|53306|14056||
Ranies|ST|305|52017|11827||
Rankwitz|MV|354|53946|13927||
Rannstedt|TH|364|51083|11550||
Ranschbach|RP|334|49196|8029||
Ransweiler|RP|66|49667|7767||
Rantum|SH|164|54846|8293||
Rantzau|SH|167|54250|10517||
Ranzin|MV|354|53949|13528||
Rappin|MV|355|54509|13384||
Rascheid|RP|340|49717|6933||
Rastdorf|NI|79|52914|7709||
Rastorf|SH|167|54267|10283||
Rathebur|MV|354|53742|13786||
Rathen|SN|332|50958|14088||
Rathjensdorf|SH|167|54183|10433||
Rathmannsdorf|ST|305|51821|11627||
Rathskirchen|RP|66|49617|7717||
Rathsweiler|RP|175|49600|7467||
Ratshausen|BW|381|48194|8795||
Rattelsdorf|TH|298|50817|11767||
Rattenkirchen|BY|221|48242|12315||
Ratzert|RP|235|50650|7617||
Rauda|TH|298|50953|11942||
Rauhenebrach|BY|127|49883|10617||
Raumbach|RP|18|49717|7650||
Rauschwitz|TH|298|50967|11800||
Rausdorf|SH|172|53589|10330||
Rausdorf|TH|298|50867|11683||
Ravengiersburg|RP|282|49933|7483||
Ravensberg|MV|292|53990|11704||
Ravenstein|BW|226|49394|9532||
Raversbeuren|RP|282|49950|7233||
Rayerschied|RP|282|50017|7583||
Rech|RP|0|50517|7033||
Rechtenstein|BW|2|48241|9546||
Reckendorf|BY|21|50017|10833||
Reckenroth|RP|284|50230|8023||
Reckershausen|RP|282|49983|7400||
Recknitz|MV|292|53863|12298||
Reddeber|ST|125|51866|10804||
Reddelich|MV|292|54089|11851||
Redefin|MV|193|53349|11203||
Redekin|ST|147|52468|12076||
Reesdorf|SH|168|54183|10050||
Reesdorf|ST|147|52242|12170||
Reesen|ST|147|52284|11938||
Rehagen|BB|336|52166|13369||
Rehbach|RP|18|49850|7633||
Rehborn|RP|18|49733|7683||
Rehburg-Loccum Bad Rehburg|NI|236|52438|9215||
Rehburg-Loccum Loccum|NI|236|52454|9146||
Rehburg-Loccum Münchehagen|NI|236|52440|9189||
Rehburg-Loccum Rehburg|NI|236|52475|9229||
Rehburg-Loccum Winzlar|NI|236|52448|9261||
Reher|SH|171|54067|9583||
Rehfeld-Berlitt|BB|261|52950|12292||
Rehfelde Rehfelde|BB|218|52537|13916||
Rehfelde Werder|BB|218|52520|13946||
Rehfelde Zinndorf|BB|218|52503|13926||
Rehhorst|SH|172|53883|10467||
Rehlingen|NI|197|53106|10221||
Rehlingen-Siersburg|SL|302|49376|6684||
Rehm-Flehde-Bargen|SH|161|54283|9017||
Rehmsdorf|ST|42|51061|12214||
Rehsen|ST|373|51828|12498||
Rehungen|TH|237|51383|10523||
Rehweiler|RP|175|49486|7442||
Reich|RP|282|50000|7433||
Reichenbach|BY|173|50424|11413||
Reichenbach|RP|31|49641|7287||
Reichenbach|TH|298|50869|11878||
Reichenbach am Heuberg|BW|341|48133|8850||
Reichenberg|RP|284|50150|7767||
Reichenhain|BB|76|51460|13429||
Reichenow-Möglin|BB|218|52656|14094||
Reichenow-Möglin Möglin|BB|218|52665|14110||
Reichenow-Möglin Reichenow|BB|218|52647|14078||
Reichenwalde Dahmsdorf|BB|249|52233|13983||
Reichenwalde Kolpin|BB|249|52283|13983||
Reichenwalde Reichenwalde|BB|249|52267|14000||
Reichertshausen|BY|265|48467|11517||
Reichmannsdorf|TH|301|50550|11258||
Reicho|ST|373|51806|13117||
Reichshof|NW|244|50928|7643||
Reichsthal|RP|66|49600|7733||
Reichstädt|TH|112|50922|12234||
Reichweiler|RP|175|49533|7283||
Reidenhausen|RP|51|50050|7317||
Reifenberg|RP|335|49283|7510||
Reiferscheid|RP|4|50650|7550||
Reiff|RP|75|50100|6200||
Reiffelbach|RP|18|49683|7683||
Reifferscheid|RP|0|50405|6885||
Reimerath|RP|356|50300|6967||
Reimershagen|MV|292|53672|12176||
Reinberg|MV|355|54212|13252||
Reinhardshagen|HE|150|51492|9608||
Reinhardtsdorf-Schöna|SN|332|50895|14200||
Reinholterode|TH|73|51422|10194||
Reinsbüttel|SH|161|54179|8912||
Reinsdorf|ST|42|51294|11601||
Reinsdorf|TH|176|51333|11267||
Reinshagen|MV|292|54029|11914||
Reinstedt|ST|125|51759|11353||
Reinstädt|TH|298|50809|11474||
Reipeldingen|RP|75|50083|6183||
Reipoltskirchen|RP|175|49633|7667||
Reisdorf|TH|364|51102|11559||
Reiser, Gemeinde Gars am Inn|BY|221|48153|12317||
Reitwein|BB|218|52501|14582||
Reitzenhain|RP|284|50150|7783||
Reken|NW|35|51832|7035||
Relsberg|RP|175|49600|7667||
Remchingen|BW|81|48951|8573||
Remda-Teichel|TH|301|50764|11250||
Remlin|MV|292|53906|12664||
Remmels|SH|168|54117|9650||
Remplin|MV|209|53754|12697||
Remseck am Neckar|BW|191|48878|9267||
Remshalden|BW|278|48815|9424||
Remstädt|TH|110|50979|10688||
Rendswühren|SH|167|54083|10183||
Renkenberge|NI|79|52900|7383||
Rennau|NI|132|52296|10912||
Renquishausen|BW|341|48083|8900||
Renthendorf|TH|298|50800|11967||
Rentwertshausen|TH|307|50455|10439||
Renzow|MV|239|53623|11150||
Reppichau|ST|11|51811|12079||
Rerik|MV|292|54100|11617||
Ressen-Zaue|BB|56|52036|14162||
Rethwisch|SH|171|53867|9586||
Rethwisch|SH|172|53783|10450||
Rettenbach am Auerberg|BY|259|47774|10750||
Retterath|RP|356|50267|7017||
Rettersen|RP|4|50700|7500||
Rettershain|RP|284|50150|7833||
Rettert|RP|284|50231|7938||
Retzau|ST|11|51725|12314||
Retzin|BB|270|53114|11995||
Retzow|BB|126|52625|12686||
Retzow|MV|193|53369|12195||
Reudelsterz|RP|208|50317|7150||
Reuden|ST|11|52069|12303||
Reuden|ST|42|51111|12195||
Reupzig|ST|11|51736|12067||
Reurieth|TH|136|50450|10650||
Reut|BY|296|48317|12933||
Reute|BW|78|48083|7817||
Reuterstadt Stavenhagen|MV|209|53697|12905||
Reuth|RP|356|50300|6483||
Reuth|SN|353|50470|11959||
Reuth bei Erbendorf|BY|337|49844|12121||
Reuthen|BB|321|51591|14527||
Reußenköge|SH|164|54602|8903||
Rhauderfehn|NI|183|53136|7575||
Rheinhausen|BW|78|48227|7711||
Rheinmünster|BW|271|48758|8050||
Rheinsberg Braunsberg|BB|261|53050|12833||
Rheinsberg Dierberg|BB|261|53033|12967||
Rheinsberg Dorf Zechlin|BB|261|53133|12767||
Rheinsberg Flecken Zechlin|BB|261|53150|12767||
Rheinsberg Großzerlang|BB|261|53183|12950||
Rheinsberg Heinrichsdorf|BB|261|53050|12950||
Rheinsberg Kagar|BB|261|53133|12817||
Rheinsberg Kleinzerlang|BB|261|53183|12917||
Rheinsberg Linow|BB|261|53100|12833||
Rheinsberg Luhme|BB|261|53183|12833||
Rheinsberg Schwanow|BB|261|53050|12867||
Rheinsberg Wallitz|BB|261|53117|12767||
Rheinsberg Zechlinerhütte|BB|261|53150|12883||
Rheinsberg Zechow|BB|261|53050|12917||
Rheinsberg Zühlen|BB|261|53083|12817||
Rhoden|ST|125|52014|10658||
Rhönblick|TH|307|50545|10365||
Ribbeck|BB|126|52625|12751||
Riebau|ST|5|52856|11277||
Ried|BY|1|48290|11044||
Riedbach|BY|127|50100|10467||
Riedelberg|RP|335|49183|7450||
Rieden am Forggensee|BY|259|47617|10717||
Riedenheim|BY|380|49557|9978||
Riedhausen|BW|272|47909|9428||
Riegenroth|RP|282|50050|7583||
Riekofen|BY|275|48917|12350||
Rieplos|BB|249|52284|13907||
Rieps|MV|239|53775|10865||
Riesbürg|BW|258|48850|10433||
Riesdorf|ST|11|51692|12110||
Riesigk|ST|373|51825|12466||
Riesweiler|RP|282|49959|7557||
Riethgen|TH|333|51250|11117||
Riethnordhausen|ST|206|51421|11237||
Rietz-Neuendorf Ahrensdorf|BB|249|52167|14083||
Rietz-Neuendorf Alt Golm|BB|249|52300|14117||
Rietz-Neuendorf Behrensdorf|BB|249|52183|14050||
Rietz-Neuendorf Birkholz|BB|249|52200|14200||
Rietz-Neuendorf Buckow|BB|249|52183|14167||
Rietz-Neuendorf Drahendorf|BB|249|52283|14233||
Rietz-Neuendorf Glienicke|BB|249|52200|14083||
Rietz-Neuendorf Groß Rietz|BB|249|52217|14217||
Rietz-Neuendorf Görzig|BB|249|52233|14200||
Rietz-Neuendorf Herzberg|BB|249|52217|14117||
Rietz-Neuendorf Neubrück (Spree)|BB|249|52267|14283||
Rietz-Neuendorf Pfaffendorf|BB|249|52267|14167||
Rietz-Neuendorf Sauen|BB|249|52267|14217||
Rietz-Neuendorf Wilmersdorf|BB|249|52267|14133||
Rietzel|ST|147|52278|12016||
Rietzneuendorf-Staakow|BB|56|52019|13683||
Rimbach|BY|296|48467|12650||
Rimsberg|RP|31|49650|7217||
Ringe|NI|111|52583|6933||
Ringfurth|ST|326|52381|11904||
Ringgau|HE|366|51083|10067||
Ringleben|TH|333|51100|10950||
Ringsberg|SH|169|54807|9598||
Ringstedt|NI|54|53561|8849||
Rinnthal|RP|334|49217|7917||
Rinteln Ahe|NI|306|52184|9138||
Rinteln Deckbergen|NI|306|52202|9168||
Rinteln Engern|NI|306|52195|9107||
Rinteln Exten|NI|306|52169|9096||
Rinteln Friedrichswald|NI|306|52135|9148||
Rinteln Goldbeck|NI|306|52103|9152||
Rinteln Hohenrode|NI|306|52171|9149||
Rinteln Kohlenstädt|NI|306|52186|9149||
Rinteln Krankenhagen|NI|306|52154|9081||
Rinteln Möllenbeck|NI|306|52164|9032||
Rinteln Rinteln|NI|306|52179|9071||
Rinteln Schaumburg|NI|306|52200|9188||
Rinteln Steinbergen|NI|306|52210|9120||
Rinteln Strücken|NI|306|52167|9116||
Rinteln Todenmann|NI|306|52212|9054||
Rinteln Uchtorf|NI|306|52158|9099||
Rinteln Volksen|NI|306|52143|9107||
Rinteln Wennenkamp|NI|306|52145|9138||
Rinteln Westendorf|NI|306|52203|9148||
Rinzenberg|RP|31|49683|7133||
Rippach|ST|42|51227|12063||
Rippershausen|TH|307|50600|10350||
Ristedt|ST|5|52646|11078||
Ritschenhausen|TH|307|50510|10432||
Ritterode|ST|206|51639|11446||
Rittersdorf|TH|364|50817|11233||
Rittersheim|RP|66|49665|8058||
Ritzerau|SH|163|53667|10567||
Ritzerow|MV|209|53661|12965||
Ritzgerode|ST|206|51606|11295||
Rivenich|RP|28|49876|6845||
Riveris|RP|340|49717|6767||
Rochau|ST|326|52707|11745||
Rockenstuhl|TH|360|50633|9933||
Rockeskyll|RP|356|50250|6700||
Rockhausen|TH|144|50902|11041||
Rockstedt|TH|176|51285|10762||
Rodden|ST|300|51334|12160||
Rodder|RP|0|50395|6859||
Rodeberg|TH|347|51217|10317||
Rodenbach|RP|148|49473|7658||
Rodenbach|RP|235|50638|7650||
Rodenbek|SH|168|54283|10017||
Rodenberg Algesdorf|NI|306|52324|9343||
Rodenberg Rodenberg|NI|306|52303|9346||
Rodenwalde|MV|193|53438|10935||
Rodenäs|SH|164|54883|8700||
Rodershausen|RP|75|49983|6200||
Rodewald|NI|236|52666|9482||
Rodishain|TH|237|51542|10920||
Roduchelstorf|MV|239|53821|10986||
Roes|RP|51|50243|7258||
Rogeez|MV|209|53388|12393||
Roggenstorf|MV|239|53914|11066||
Roggentin|MV|209|53334|12883||
Roggosen|BB|321|51704|14461||
Rohlstorf|SH|170|53967|10389||
Rohrbach|RP|31|49583|7267||
Rohrbach|RP|282|49883|7417||
Rohrbach|TH|301|50600|11217||
Rohrbach|TH|364|51067|11400||
Rohrberg|ST|5|52708|11041||
Rohrberg|TH|73|51417|10017||
Rohrsheim|ST|125|52019|10832||
Roitham bei Stein an der Traun|BY|338|48000|12550||
Roklum|NI|375|52067|10741||
Rollshausen|NI|116|51567|10217||
Rollwitz|MV|354|53473|13978||
Rom|MV|193|53445|11949||
Rommersheim|RP|75|50200|6450||
Rondeshagen|SH|163|53750|10633||
Ronneburg|HE|199|50228|9056||
Rorodt|RP|28|49767|7050||
Rosa|TH|307|50712|10250||
Rosbach vor der Höhe Nieder-Rosbach|HE|370|50299|8708||
Rosbach vor der Höhe Ober-Rosbach|HE|370|50305|8690||
Rosbach vor der Höhe Rodheim vor der Höhe|HE|370|50265|8698||
Roschbach|RP|334|49246|8119||
Roscheid|RP|75|50117|6183||
Rosdorf|SH|171|53978|9727||
Roseburg|SH|163|53530|10626||
Rosenau|BB|269|52329|12358||
Rosenbach|SN|115|51088|14736||
Rosenberg|BW|226|49456|9473||
Rosendahl|NW|52|52017|7217||
Rosendorf|TH|299|50767|11783||
Rosengarten|BW|314|49083|9700||
Rosengarten|NI|124|53406|9926||
Rosenheim|RP|4|50712|7851||
Rosenkopf|RP|335|49350|7433||
Rosenthal-Bielatal|SN|332|50867|14050||
Rosian|ST|147|52096|12152||
Rosow|BB|343|53306|14386||
Rossau|ST|326|52791|11640||
Rossin|MV|354|53769|13705||
Rossow|MV|354|53474|14126||
Rot an der Rot|BW|29|48013|10030||
Rotenhain|RP|369|50600|7883||
Roth|RP|18|49933|7800||
Roth|RP|75|50309|6384||
Roth|RP|282|50083|7450||
Roth|RP|284|50267|7896||
Roth an der Our|RP|75|49917|6217||
Rotha|ST|206|51542|11147||
Rothemühl|MV|354|53594|13824||
Rothenbach|RP|369|50564|7903||
Rothenburg|ST|300|51646|11756||
Rothenklempenow|MV|354|53519|14204||
Rothenschirmbach|ST|206|51456|11547||
Rothselberg|RP|175|49550|7600||
Rott|BY|180|47905|10973||
Rott|RP|4|50633|7517||
Rott am Inn|BY|291|47982|12128||
Rotta|ST|373|51764|12602||
Rottelsdorf|ST|206|51582|11679||
Rotterode|TH|307|50712|10554||
Rottleben|TH|176|51362|11048||
Rottmersleben|ST|44|52213|11399||
Rottstock|BB|269|52199|12352||
Roxförde|ST|5|52434|11406||
Roßbach|RP|235|50575|7416||
Roßbach|RP|369|50605|7682||
Roßbach|ST|300|51260|11895||
Roßdorf|ST|147|52370|12181||
Roßdorf|TH|307|50700|10217||
Roßhaupten|BY|259|47650|10717||
Rubenow|MV|354|54099|13700||
Rubkow|MV|354|53935|13723||
Rubow|MV|193|53757|11571||
Rudersdorf|TH|333|51100|11450||
Ruhlsdorf|BB|22|52824|13557||
Ruhstorf an der Rott|BY|263|48433|13333||
Rukieten|MV|292|53899|12155||
Rumbach|RP|335|49097|7788||
Rumohr|SH|168|54256|10024||
Ruppertsecken|RP|66|49650|7883||
Ruppertshofen|RP|284|50201|7806||
Ruschberg|RP|31|49620|7289||
Rustenfelde|TH|73|51400|10000||
Ruthenbeck|MV|193|53531|11707||
Ruthweiler|RP|175|49550|7367||
Rutsweiler am Glan|RP|175|49533|7450||
Rutsweiler an der Lauter|RP|175|49567|7617||
Ruttersdorf-Lotschen|TH|298|50883|11733||
Räbke|NI|132|52196|10879||
Rätzlingen|NI|344|52976|10675||
Rätzlingen|ST|44|52402|11114||
Röcken|ST|42|51241|12115||
Röckingen|BY|12|49055|10560||
Röckwitz|MV|209|53707|13102||
Röddelin|BB|343|53102|13444||
Rödelhausen|RP|282|50000|7333||
Rödelmaier|BY|290|50320|10277||
Röderaue|SN|210|51388|13458||
Rödermark|HE|250|49974|8828||
Rödern|RP|282|49950|7450||
Rödgen|ST|11|51640|12186||
Rögling|BY|65|48850|10950||
Rögnitz|MV|239|53611|11023||
Röhl|RP|75|49933|6583||
Röhrig|TH|73|51333|10033||
Röhrsdorf|SN|48|50862|12834||
Römerberg|RP|286|49295|8407||
Römerstein|BW|280|48496|9515||
Römerstein Donnstetten|BW|280|48516|9566||
Römerstein Zainingen|BW|280|48483|9547||
Römnitz|SH|163|53717|10767||
Römstedt|NI|344|53100|10650||
Rönnebeck|BB|246|53004|13041||
Rösa|ST|11|51616|12491||
Rötsweiler-Nockenthal|RP|31|49717|7267||
Röttlerweiler|BW|194|47632|7659||
Rüber|RP|208|50300|7367||
Rückeroth|RP|369|50562|7745||
Rückersdorf|TH|112|50822|12220||
Rückholz|BY|259|47667|10550||
Rückweiler|RP|31|49583|7233||
Rüde|SH|169|54824|9572||
Rüdenau|BY|215|49711|9179||
Rüdenhausen|BY|156|49765|10340||
Rüdersdorf bei Berlin|BB|218|52471|13774||
Rüdershausen|NI|116|51583|10267||
Rügge|SH|169|54683|9767||
Rühn|MV|292|53821|11940||
Rühstädt|BB|270|52917|11867||
Rüscheid|RP|235|50533|7567||
Rüssingen|RP|66|49616|8088||
Rüterberg|MV|193|53152|11184||
Rüthnick|BB|261|52881|12996||
Rüting|MV|239|53794|11221||
Saalburg-Ebersdorf|TH|299|50492|11700||
Saaldorf-Surheim|BY|25|47875|12942||
Saaleplatte|TH|364|51008|11580||
Saalfelder Höhe|TH|301|50614|11306||
Saalow|BB|336|52194|13376||
Saalstadt|RP|335|49317|7550||
Saara|TH|112|50850|11967||
Saarmund|BB|269|52316|13125||
Saathain|BB|76|51463|13464||
Sachau|ST|5|52474|11261||
Sachsenbrunn|TH|136|50447|10950||
Sachsendorf|ST|305|51866|11882||
Sachsenhagen Nienbrügge|NI|306|52383|9227||
Sachsenhagen Sachsenhagen|NI|306|52389|9222||
Sachsenhausen|TH|364|51050|11367||
Sacrow-Waldow|BB|56|51956|14128||
Sadenbeck|BB|270|53187|12265||
Sahms|SH|163|53525|10533||
Salem|SH|163|53656|10826||
Sallneck|BW|194|47723|7772||
Salm|RP|356|50153|6691||
Salz|RP|369|50510|7964||
Salzburg|RP|369|50667|8050||
Salzfurtkapelle|ST|11|51694|12179||
Salzgitter Bad|NI|304|52053|10373||
Salzgitter Barum|NI|304|52124|10351||
Salzgitter Beddingen|NI|304|52178|10483||
Salzgitter Beinum|NI|304|52075|10412||
Salzgitter Bleckenstedt|NI|304|52178|10407||
Salzgitter Bruchmachtersen|NI|304|52144|10300||
Salzgitter Calbecht|NI|304|52092|10378||
Salzgitter Drütte|NI|304|52153|10444||
Salzgitter Engelnstedt|NI|304|52169|10354||
Salzgitter Engenrode|NI|304|52088|10367||
Salzgitter Flachstöckheim|NI|304|52086|10439||
Salzgitter Gebhardshagen|NI|304|52108|10357||
Salzgitter Gitter|NI|304|52036|10353||
Salzgitter Groß Mahner|NI|304|52051|10409||
Salzgitter Hallendorf|NI|304|52154|10379||
Salzgitter Heerte|NI|304|52125|10389||
Salzgitter Hohenrode|NI|304|52024|10349||
Salzgitter Immendorf|NI|304|52146|10443||
Salzgitter Lebenstedt|NI|304|52155|10333||
Salzgitter Lesse|NI|304|52161|10257||
Salzgitter Lichtenberg|NI|304|52128|10290||
Salzgitter Lobmachtersen|NI|304|52101|10423||
Salzgitter Ohlendorf|NI|304|52062|10446||
Salzgitter Osterlinde|NI|304|52129|10249||
Salzgitter Reppner|NI|304|52173|10308||
Salzgitter Ringelheim|NI|304|52037|10310||
Salzgitter Salder|NI|304|52136|10336||
Salzgitter Sauingen|NI|304|52189|10412||
Salzgitter Thiede|NI|304|52188|10479||
Salzgitter Watenstedt|NI|304|52146|10407||
Salzgitter Üfingen|NI|304|52201|10411||
Salzwedel Stappenbeck|ST|5|52817|11233||
Samern|NI|111|52298|7264||
Sandauerholz|ST|326|52793|12005||
Sandbeiendorf|ST|44|52396|11719||
Sandbostel|NI|294|53409|9129||
Sande Cäciliengroden|NI|99|53485|8050||
Sande Dykhausen|NI|99|53499|7965||
Sande Mariensiel|NI|99|53512|8052||
Sande Neustadtgödens|NI|99|53478|7986||
Sande Sande|NI|99|53485|8027||
Sande Sanderbusch|NI|99|53508|8016||
Sandersdorf Heideloh|ST|11|51633|12200||
Sandersdorf Ramsin|ST|11|51617|12233||
Sandersdorf Renneritz|ST|11|51600|12233||
Sandersdorf Sandersdorf|ST|11|51633|12267||
Sandersdorf Zscherndorf|ST|11|51617|12267||
Sanitz|MV|292|54078|12376||
Sankt Alban|RP|66|49683|7867||
Sankt Aldegund|RP|51|50083|7133||
Sankt Annen|SH|161|54346|9079||
Sankt Bernhard|TH|136|50459|10596||
Sankt Johann|RP|204|49868|8014||
Sankt Johann|RP|208|50350|7200||
Sankt Katharinen|RP|18|49867|7767||
Sankt Oswald-Riedlhütte|BY|98|48900|13417||
Sankt Ottilien|BY|180|48096|11045||
Sankt Thomas|RP|75|50067|6600||
Sanne|ST|326|52658|11942||
Sanne-Kerkuhn|ST|326|52825|11442||
Sanzkow|MV|209|53891|13122||
Sargenroth|RP|282|49933|7517||
Sargstedt|ST|125|51941|10987||
Sarkwitz|SH|165|54003|10710||
Sarlhusen|SH|171|54023|9793||
Sarmersbach|RP|356|50233|6883||
Sarnow|MV|354|53751|13628||
Sarow|MV|209|53794|13100||
Sarzbüttel|SH|161|54117|9183||
Sassen|MV|354|54024|13188||
Sassen|RP|356|50267|6967||
Saterland|NI|49|53103|7682||
Satow|MV|209|53409|12381||
Satow|MV|292|53989|11891||
Satzkorn|BB|268|52474|12990||
Saubach|ST|42|51214|11525||
Sauerthal|RP|284|50086|7821||
Saulheim|RP|7|49877|8136||
Saustrup|SH|169|54667|9767||
Sauzin|MV|354|54035|13785||
Saxler|RP|356|50133|6900||
Saßleben|BB|247|51759|13986||
Schaafhausen|NI|196|53073|11071||
Schachtebich|TH|73|51400|10050||
Schackendorf|SH|170|53945|10311||
Schackensleben|ST|44|52196|11419||
Schackenthal|ST|305|51739|11589||
Schacksdorf|BB|76|51615|13762||
Schackstedt|ST|305|51716|11615||
Schadeleben|ST|305|51837|11360||
Schadewitz|BB|76|51561|13482||
Schafstedt|SH|161|54083|9300||
Schalkenbach|RP|0|50495|7146||
Schalkenmehren|RP|356|50165|6861||
Schalkham|BY|181|48483|12417||
Schalkholz|SH|161|54247|9258||
Schallbach|BW|194|47650|7633||
Schallodenbach|RP|148|49550|7717||
Schankweiler|RP|75|49900|6383||
Schaprode|MV|355|54514|13167||
Scharfbillig|RP|75|49932|6555||
Scharnhorst|NI|46|52717|10283||
Schartau|ST|147|52290|11789||
Schauen|ST|125|51946|10717||
Schauenburg|HE|150|51286|9272||
Schauerberg|RP|335|49317|7583||
Schauren|RP|31|49807|7237||
Schauren|RP|51|50017|7267||
Schefflenz|BW|226|49396|9273||
Scheggerott|SH|169|54667|9817||
Scheibe-Alsbach|TH|319|50488|11062||
Scheibenhardt|RP|106|48981|8140||
Scheid|RP|356|50359|6422||
Scheiditz|TH|298|50905|11754||
Scheidt|RP|284|50339|7914||
Scheitenkorb|RP|75|50017|6200||
Schelkau|ST|42|51101|12002||
Schellbach|ST|42|50977|12117||
Schelldorf|ST|326|52473|11979||
Schellweiler|RP|175|49514|7392||
Schemmerhofen|BW|29|48170|9794||
Schenefeld|SH|166|53600|9850||
Schenkelberg|RP|369|50584|7783||
Schenkenberg|BB|269|52390|12711||
Schenkenberg|BB|343|53367|13950||
Schenkendorf|BB|56|52278|13595||
Schenkenhorst|ST|5|52603|11396||
Schermcke|ST|44|52058|11287||
Schernebeck|ST|326|52465|11731||
Schernfeld|BY|74|48900|11100||
Schernikau|ST|326|52627|11767||
Scheuder|ST|11|51768|12079||
Scheuern|RP|75|50017|6300||
Schielo|ST|125|51619|11220||
Schierau|ST|11|51748|12283||
Schieren|SH|170|53944|10391||
Schierensee|SH|168|54250|9983||
Schierke|ST|125|51764|10662||
Schiersfeld|RP|66|49700|7767||
Schiesheim|RP|284|50277|8055||
Schiffmühle|BB|218|52807|14045||
Schilda|BB|76|51600|13383||
Schildow|BB|246|52636|13376||
Schillingstedt|TH|333|51233|11200||
Schillsdorf|SH|167|54117|10133||
Schimberg|TH|73|51267|10150||
Schimm|MV|239|53824|11571||
Schindhard|RP|335|49142|7822||
Schinkel|SH|168|54367|9950||
Schinne|ST|326|52659|11730||
Schiphorst|SH|163|53708|10461||
Schipkau Annahütte|BB|247|51561|13882||
Schipkau Annahütte, Annahütte|BB|247|51563|13896||
Schipkau Annahütte, Annahütte-Siedlung|BB|247|51562|13874||
Schipkau Annahütte, Herrnnmühle|BB|247|51556|13889||
Schipkau Annahütte, Karl-Marx-Siedlung|BB|247|51564|13869||
Schipkau Drochow|BB|247|51569|13924||
Schipkau Hörlitz|BB|247|51530|13951||
Schipkau Klettwitz|BB|247|51542|13899||
Schipkau Meuro|BB|247|51550|13924||
Schipkau Schipkau|BB|247|51510|13898||
Schkopau Burgliebenau|ST|300|51400|12033||
Schkopau Döllnitz|ST|300|51400|12033||
Schkopau Ermlitz|ST|300|51383|12167||
Schkopau Hohenweiden|ST|300|51417|11933||
Schkopau Korbetha|ST|300|51400|11967||
Schkopau Lochau|ST|300|51400|12067||
Schkopau Raßnitz|ST|300|51400|12100||
Schkopau Röglitz|ST|300|51400|12133||
Schkopau Schkopau|ST|300|51400|11983||
Schkortleben|ST|42|51243|12017||
Schköna|ST|373|51681|12537||
Schlabendorf|BB|56|51808|13821||
Schladt|RP|28|50033|6833||
Schlagenthin|ST|147|52465|12280||
Schlammersdorf|BY|233|49800|11733||
Schlanstedt|ST|125|52012|11031||
Schlaubetal|BB|249|52129|14511||
Schlaubetal Bremsdorf|BB|249|52150|14500||
Schlaubetal Fünfeichen|BB|249|52150|14533||
Schlaubetal Kieselwitz|BB|249|52117|14500||
Schleberoda|ST|42|51238|11804||
Schlechtsart|TH|136|50328|10622||
Schleesen|ST|373|51784|12488||
Schlegel|TH|299|50400|11617||
Schleich|RP|340|49817|6833||
Schleid|RP|75|50067|6483||
Schleifreisen|TH|298|50883|11817||
Schlema|SN|86|50598|12659||
Schlemmin|MV|355|54222|12683||
Schlepzig|BB|56|52033|13900||
Schlesen|SH|167|54322|10334||
Schleusegrund|TH|136|50523|10867||
Schlichting|SH|161|54311|9089||
Schlierschied|RP|282|49867|7433||
Schloen|MV|209|53537|12786||
Schlotfeld|SH|171|53956|9582||
Schloß Holte-Stukenbrock|NW|118|51900|8617||
Schloßböckelheim|RP|18|49800|7750||
Schlöben|TH|298|50894|11689||
Schmachtenhagen|BB|246|52768|13326||
Schmadebeck|MV|292|54042|11821||
Schmalenberg|RP|335|49333|7733||
Schmalensee|SH|170|54083|10270||
Schmalstede|SH|168|54200|10033||
Schmalzerode|ST|206|51494|11493||
Schmargendorf|BB|343|52982|13958||
Schmarsow|MV|354|53876|13212||
Schmatzfeld|ST|125|51892|10765||
Schmatzin|MV|354|53925|13552||
Schmedeswurth|SH|161|53917|9050||
Schmeheim|TH|136|50567|10583||
Schmergow|BB|269|52454|12812||
Schmidthachenbach|RP|31|49733|7467||
Schmiedeberg|BB|343|53143|13952||
Schmiedehausen|TH|364|51067|11667||
Schmieritz|TH|299|50717|11800||
Schmilau|SH|163|53662|10757||
Schmilkendorf|ST|373|51926|12631||
Schmitshausen|RP|335|49300|7517||
Schmitt|RP|51|50167|7017||
Schmittweiler|RP|18|49683|7700||
Schmißberg|RP|31|49667|7200||
Schmogrow-Fehrow|BB|321|51850|14233||
Schmon|ST|300|51345|11544||
Schmorda|TH|299|50645|11586||
Schmölln-Putzkau|SN|23|51117|14233||
Schnabelwaid|BY|24|49812|11583||
Schnackenburg|NI|196|53037|11564||
Schnakenbek|SH|163|53383|10500||
Schnarup-Thumby|SH|169|54650|9650||
Schneckenhausen|RP|148|49538|7745||
Schneeberg|BY|215|49640|9251||
Schnega Bahnhof Varbitz|NI|196|52868|10804||
Schnega Billerbeck|NI|196|52874|10873||
Schnega Gielau|NI|196|52859|10851||
Schnega Gielauer Mühle|NI|196|52862|10857||
Schnega Gledeberg|NI|196|52882|10859||
Schnega Grotenhof|NI|196|52904|10894||
Schnega Göhr|NI|196|52900|10878||
Schnega Harpe|NI|196|52852|10884||
Schnega Harper Mühle|NI|196|52856|10894||
Schnega Kreyenhagen|NI|196|52923|10877||
Schnega Külitz|NI|196|52868|10859||
Schnega Leisten|NI|196|52877|10902||
Schnega Loitze|NI|196|52904|10834||
Schnega Lütenthien|NI|196|52895|10864||
Schnega Molden|NI|196|52894|10835||
Schnega Oldendorf|NI|196|52892|10907||
Schnega Oldendorfer Mühle|NI|196|52896|10907||
Schnega Proitze|NI|196|52891|10836||
Schnega Proitzer Mühle|NI|196|52891|10846||
Schnega Schnega|NI|196|52890|10892||
Schnega Schnega/Bahnhof|NI|196|52867|10894||
Schnega Schäpingen|NI|196|52865|10839||
Schnega Solkau|NI|196|52910|10839||
Schnega Starrel|NI|196|52920|10909||
Schnega Thune|NI|196|52855|10912||
Schnega Warpke|NI|196|52862|10867||
Schnega Winterweyhe|NI|196|52915|10899||
Schnellin|ST|373|51762|12710||
Schneppenbach|RP|18|49850|7417||
Schnorbach|RP|282|49983|7617||
Schoden|RP|340|49633|6583||
Scholen|NI|62|52733|8767||
Schollbrunn|BY|200|49835|9464||
Schollene|ST|326|52677|12219||
Schopsdorf|ST|147|52236|12225||
Schorstedt|ST|326|52709|11655||
Schortens Accum|NI|99|53544|8013||
Schortens Addernhausen|NI|99|53545|7905||
Schortens Grafschaft|NI|99|53555|7984||
Schortens Heidmühle|NI|99|53542|7932||
Schortens Middelsfähr|NI|99|53521|8044||
Schortens Oestringfelde|NI|99|53543|7919||
Schortens Ostiem|NI|99|53533|7968||
Schortens Roffhausen|NI|99|53527|8036||
Schortens Schoost|NI|99|53521|7917||
Schortens Schortens|NI|99|53528|7945||
Schortens Sillenstede|NI|99|53573|7987||
Schortens Upjever|NI|99|53544|7885||
Schortewitz|ST|11|51652|12024||
Schossin|MV|193|53544|11217||
Schraden|BB|76|51425|13695||
Schrampe|ST|5|52892|11442||
Schrenz|ST|11|51588|12072||
Schrepkow|BB|270|52978|12111||
Schretstaken|SH|163|53583|10550||
Schrum|SH|161|54183|9250||
Schuhlen-Wiese|BB|56|52061|14107||
Schuld|RP|0|50448|6889||
Schulenberg|MV|355|54129|12589||
Schulenberg im Oberharz|NI|109|51833|10433||
Schulendorf|SH|163|53473|10561||
Schulzendorf|BB|246|53036|13049||
Schutz|RP|356|50133|6750||
Schutzbach|RP|4|50750|7900||
Schwaara|TH|112|50904|12143||
Schwabbruck|BY|362|47825|10836||
Schwabhausen|TH|110|50888|10731||
Schwaigen|BY|103|47617|11150||
Schwall|RP|282|50150|7550||
Schwanbeck|MV|209|53730|13443||
Schwandorf|BY|310|49324|12099||
Schwanebeck|BB|22|52625|13544||
Schwanebeck|BB|269|52176|12627||
Schwanefeld|ST|44|52265|11092||
Schwanheide|MV|193|53429|10683||
Schwanheim|RP|335|49167|7883||
Schwanstetten|BY|295|49325|11123||
Schwartbuck|SH|167|54358|10479||
Schwarz|MV|209|53224|12785||
Schwarza|TH|307|50619|10530||
Schwarzach|BW|226|49371|8983||
Schwarzach am Main|BY|156|49800|10230||
Schwarzach bei Nabburg|BY|310|49410|12227||
Schwarzbach|BB|247|51450|13933||
Schwarzbach|TH|112|50797|11875||
Schwarzburg|TH|301|50643|11192||
Schwarzen|RP|282|49967|7333||
Schwarzenbach|BY|233|49725|11998||
Schwarzenbach am Wald|BY|140|50285|11625||
Schwarzenborn|RP|28|50033|6717||
Schwarzerden|RP|18|49850|7517||
Schwarzholz|ST|326|52746|11975||
Schwedeneck|SH|168|54467|10083||
Schweickershausen|TH|136|50239|10630||
Schweighausen|RP|284|50283|7750||
Schweighofen|RP|334|49040|7994||
Schweindorf|NI|374|53600|7467||
Schweinitz|ST|147|52109|12196||
Schweinschied|RP|18|49700|7567||
Schweisweiler|RP|66|49583|7817||
Schweix|RP|335|49133|7517||
Schwemsal|ST|11|51627|12557||
Schwenda|ST|206|51560|11021||
Schwentinental|SH|167|54294|10217||
Schweppenhausen|RP|18|49927|7800||
Schwerbach|RP|31|49900|7350||
Schwerin|BB|56|52150|13633||
Schweringen|NI|236|52750|9183||
Schwerinsburg|MV|354|53737|13678||
Schwerinsdorf|NI|183|53310|7660||
Schwerstedt|TH|333|51156|10921||
Schwerstedt|TH|364|51067|11283||
Schwerz|ST|300|51565|12133||
Schwesing|SH|164|54495|9135||
Schwickershausen|TH|307|50456|10372||
Schwielowsee|BB|269|52339|12972||
Schwienau|NI|344|53006|10445||
Schwiesau|ST|5|52598|11258||
Schwifting|BY|180|48046|10928||
Schwinkendorf|MV|209|53643|12684||
Schwirzheim|RP|75|50233|6533||
Schwissel|SH|170|53900|10300||
Schwobfeld|TH|73|51283|10100||
Schwollen|RP|31|49706|7175||
Schwülper|NI|108|52348|10446||
Schäplitz|ST|326|52626|11619||
Schömberg|TH|112|50760|12020||
Schömerich|RP|340|49633|6700||
Schöna-Kolpien|BB|76|51825|13450||
Schönau|RP|335|49061|7748||
Schönau an der Brend|BY|290|50381|10104||
Schönbach|RP|356|50217|6950||
Schönbeck|MV|209|53582|13572||
Schönbek|SH|168|54167|9967||
Schönberg|BY|98|48840|13337||
Schönberg|BY|221|48333|12433||
Schönberg|MV|239|53844|10933||
Schönberg|RP|28|49767|6917||
Schönberg|ST|326|52880|11825||
Schönberg (Holstein)|SH|167|54390|10378||
Schönborn|RP|66|49633|7767||
Schönborn|RP|282|49950|7467||
Schönborn|RP|284|50302|7994||
Schönbrunn|BW|285|49411|8928||
Schönbrunn|BY|21|49857|10690||
Schöndorf|RP|340|49678|6743||
Schöndorf|TH|299|50617|11695||
Schönebeck|BB|270|53060|12233||
Schöneberg|BB|343|53008|14143||
Schöneberg|RP|4|50667|7600||
Schöneberg|RP|18|49917|7750||
Schöneck|HE|199|50206|8833||
Schöneiche|BB|336|52222|13514||
Schönenberg|BW|194|47794|7882||
Schönerlinde|BB|22|52654|13445||
Schönermark|BB|246|53007|13120||
Schönewerda|TH|176|51324|11366||
Schönewörde|NI|108|52633|10633||
Schönfeld|BB|22|52833|13567||
Schönfeld|BB|343|53343|14139||
Schönfeld|MV|209|53852|12958||
Schönfeld|ST|326|52726|12062||
Schönfließ|BB|246|52656|13338||
Schöngleina|TH|298|50908|11724||
Schönhagen|BB|270|52962|12182||
Schönhagen|BB|336|52213|13146||
Schönhagen|TH|73|51339|10021||
Schönhausen|MV|209|53554|13700||
Schönhorst|SH|168|54226|10106||
Schönow|BB|22|52677|13536||
Schönow|BB|343|53179|14153||
Schöntal|BW|141|49352|9509||
Schönteichen|SN|23|51300|14050||
Schönwald|BB|56|51985|13723||
Schönwalde|BB|22|52678|13440||
Schönwalde|BB|126|52619|13126||
Schönwalde|MV|354|53544|13905||
Schönwalde (Altmark)|ST|326|52467|11800||
Schönwölkau|SN|238|51517|12483||
Schöps|TH|298|50833|11600||
Schöpstal|SN|115|51183|14893||
Schülldorf|SH|168|54300|9733||
Schüller|RP|356|50333|6583||
Schülp|SH|161|54243|8932||
Schülp bei Nortorf|SH|168|54167|9883||
Schürdt|RP|4|50667|7550||
Schürensöhlen|SH|163|53767|10483||
Schützberg|ST|373|51790|12824||
Seddiner See|BB|269|52272|13017||
Seebach|TH|360|50917|10417||
Seebeck-Strubensee|BB|261|52940|13021||
Seebenau|ST|5|52886|11034||
Seeblick|BB|126|52672|12378||
Seeburg|BB|126|52510|13120||
Seeburg|ST|206|51490|11703||
Seedorf|NI|294|53350|9233||
Seedorf|SH|163|53620|10866||
Seefeld|BB|22|52622|13680||
Seefeld|SH|168|54100|9493||
Seega|TH|176|51325|11034||
Seekirch|BW|29|48100|9650||
Seelbach|RP|4|50697|7626||
Seelbach|RP|284|50317|7867||
Seelen|RP|66|49600|7717||
Seesbach|RP|18|49845|7547||
Seester|SH|166|53718|9598||
Seestermühe|SH|166|53700|9567||
Seeth|SH|164|54367|9167||
Seeth-Ekholt|SH|166|53741|9730||
Seethen|ST|5|52589|11564||
Seewald|BW|97|48592|8418||
Seffern|RP|75|50067|6500||
Sefferweich|RP|75|50067|6517||
Seggebruch Schierneichen-Deinsen|NI|306|52312|9093||
Seggebruch Seggebruch|NI|306|52302|9098||
Seggebruch Tallensen-Echtorf|NI|306|52293|9092||
Seggerde|ST|44|52346|11079||
Segnitz|BY|156|49672|10144||
Sehestedt|SH|168|54367|9817||
Sehlem|RP|28|49900|6833||
Sehmatal|SN|86|50517|12983||
Seifartsdorf|TH|298|50944|11954||
Seifen|RP|4|50633|7567||
Seinsfeld|RP|75|50050|6650||
Seisla|TH|299|50650|11535||
Seitenroda|TH|298|50800|11617||
Seiwerath|RP|75|50150|6500||
Selbach|RP|4|50746|7770||
Selbelang|BB|126|52633|12714||
Selbitz|ST|373|51815|12532||
Selchenbach|RP|175|49500|7300||
Selchow|BB|56|52357|13472||
Selfkant|NW|162|51022|5930||
Selk|SH|169|54467|9567||
Sellerhausen-Stünz|SN|185|51348|12431||
Sellerich|RP|75|50233|6367||
Sellin|MV|355|54379|13674||
Selpin|MV|292|53991|12496||
Selters (Taunus)|HE|188|50350|8267||
Semlow|MV|355|54181|12657||
Semmenstedt|NI|375|52094|10697||
Sengerich|RP|75|50117|6217||
Senheim-Senhals|RP|51|50083|7208||
Senscheid|RP|0|50333|6833||
Senst|ST|373|51968|12569||
Sensweiler|RP|31|49775|7197||
Senzig|BB|56|52289|13700||
Serba|TH|298|50950|11817||
Sergen|BB|321|51702|14502||
Serno|ST|373|52003|12422||
Sessenbach|RP|369|50477|7644||
Sessenhausen|RP|369|50527|7714||
Setzin|MV|193|53411|11082||
Setzingen|BW|2|48538|10130||
Sevenig|RP|75|50022|6189||
Sevenig (Our)|RP|75|50117|6167||
Severin|MV|193|53504|11772||
Sichau|ST|5|52514|11227||
Sickerode|TH|73|51250|10117||
Siebenbach|RP|208|50383|7033||
Siebenbäumen|SH|163|53750|10533||
Siebeneichen|SH|163|53511|10618||
Siebenlehn|SN|217|51031|13308||
Siebigerode|ST|206|51565|11428||
Siedenbollentin|MV|209|53733|13381||
Siedenbrünzow|MV|209|53897|13146||
Siedenlangenbeck|ST|5|52752|11087||
Siegbach|HE|178|50739|8418||
Siegmundsburg|TH|319|50471|11052||
Siegritz|TH|136|50468|10662||
Siehdichum|BB|249|52194|14533||
Siehdichum Pohlitz|BB|249|52183|14583||
Siehdichum Rießen|BB|249|52200|14533||
Siehdichum Schernsdorf|BB|249|52200|14483||
Sien|RP|31|49695|7504||
Sienhachenbach|RP|31|49700|7483||
Sierksrade|SH|163|53733|10600||
Sierscheid|RP|0|50457|6917||
Siesbach|RP|31|49733|7233||
Siestedt|ST|44|52318|11092||
Sietow|MV|209|53446|12558||
Sietzing|BB|218|52659|14286||
Sietzsch|ST|300|51490|12178||
Sieversdorf-Hohenofen|BB|261|52825|12408||
Siezbüttel|SH|171|54052|9448||
Silberfeld|TH|112|50675|11961||
Silberhausen|TH|73|51311|10340||
Silbitz|TH|298|50950|12000||
Silkerode|TH|73|51567|10400||
Silz|MV|209|53520|12440||
Silz|RP|334|49150|7950||
Silzen|SH|171|54033|9617||
Simmershofen|BY|232|49533|10133||
Simonsberg|SH|164|54434|8977||
Simonswald|BW|78|48100|8052||
Sinntal|HE|199|50313|9623||
Sinspelt|RP|75|49973|6318||
Siptenfelde|ST|125|51644|11051||
Sirksfelde|SH|163|53667|10500||
Sitters|RP|66|49717|7783||
Sohrschied|RP|282|49900|7350||
Solkwitz|TH|299|50700|11667||
Sollerup|SH|169|54583|9317||
Sollwitt|SH|164|54600|9217||
Solpke|ST|5|52506|11286||
Sommerau|RP|340|49717|6733||
Sommerland|SH|171|53804|9538||
Sommerloch|RP|18|49877|7760||
Sommersdorf|MV|209|53794|12892||
Sonderhofen|BY|380|49593|10002||
Sonnenberg|BB|246|53019|13088||
Sonnenberg-Winnenberg|RP|31|49667|7283||
Sonnenbühl|BW|280|48383|9183||
Sonnschied|RP|31|49817|7383||
Sophienhamm|SH|168|54283|9467||
Sorge|ST|125|51693|10698||
Sornzig-Ablaß|SN|238|51222|13017||
Sosberg|RP|51|50083|7333||
Sotterhausen|ST|206|51454|11398||
Spahnharrenstätte|NI|79|52870|7603||
Spall|RP|18|49883|7683||
Spangdahlem|RP|75|49983|6683||
Spantekow|MV|354|53778|13517||
Spatzenhausen|BY|103|47717|11200||
Speichrow|BB|56|52036|14221||
Spesenroth|RP|282|50050|7450||
Spessart|RP|0|50440|7110||
Spickendorf|ST|300|51550|12133||
Spiekeroog|NI|374|53770|7695||
Spirkelbach|RP|335|49200|7883||
Splietsdorf|MV|355|54124|12931||
Sponheim|RP|18|49845|7727||
Sponholz|MV|209|53553|13367||
Spora|ST|42|51027|12261||
Sprakebüll|SH|164|54783|9083||
Spreenhagen Braunsdorf|BB|249|52367|13967||
Spreenhagen Hartmannsdorf|BB|249|52367|13850||
Spreenhagen Markgrafpieske|BB|249|52333|13950||
Spreenhagen Spreenhagen|BB|249|52324|13899||
Spreetal|SN|23|51517|14367||
Spremberg|BB|321|51570|14374||
Springstille|TH|307|50687|10528||
Sprötau|TH|333|51125|11196||
Spören|ST|11|51602|12123||
Staats|ST|326|52545|11638||
Stackelitz|ST|373|52008|12377||
Stadland|NI|368|53383|8383||
Stadlern|BY|310|49507|12612||
Stadthagen Enzen|NI|306|52325|9154||
Stadthagen Habichhorst-Blyinghausen|NI|306|52316|9244||
Stadthagen Habichhorst-Blyinghausen, Blyinghausen|NI|306|52317|9252||
Stadthagen Habichhorst-Blyinghausen, Habichhorst|NI|306|52316|9236||
Stadthagen Hobbensen|NI|306|52324|9144||
Stadthagen Hörkamp-Langenbruch|NI|306|52292|9233||
Stadthagen Krebshagen|NI|306|52301|9206||
Stadthagen Obernwöhren|NI|306|52303|9243||
Stadthagen Probsthagen|NI|306|52342|9233||
Stadthagen Reinsen-Remeringhausen|NI|306|52318|9271||
Stadthagen Stadthagen|NI|306|52320|9201||
Stadthagen Wendthagen-Ehlen|NI|306|52294|9206||
Staffhorst|NI|62|52717|8967||
Stafstedt|SH|168|54167|9667||
Stahlberg|RP|66|49667|7783||
Stahlhofen|RP|369|50394|7859||
Stahlhofen am Wiesensee|RP|369|50583|7983||
Staitz|TH|112|50718|11992||
Stakendorf|SH|167|54389|10423||
Stallwang|BY|328|49051|12655||
Stammham|BY|74|48856|11455||
Standenbühl|RP|66|49600|7983||
Stangerode|ST|206|51657|11354||
Stangheck|SH|169|54717|9867||
Starkenberg|TH|3|50984|12310||
Starkenburg|RP|28|49967|7133||
Starsiedel|ST|42|51217|12139||
Starzach|BW|342|48433|8817||
Staudt|RP|369|50467|7833||
Staufen im Breisgau|BW|39|47882|7728||
Staufenberg|NI|116|51350|9633||
Staupitz|BB|76|51534|13670||
Staven|MV|209|53628|13404||
Stavern|NI|79|52783|7417||
Stebach|RP|235|50517|7650||
Stechau|BB|76|51697|13470||
Stechlin|BB|246|53106|13042||
Stechow-Ferchesar|BB|126|52648|12450||
Stecklenberg|ST|125|51733|11088||
Stedesand|SH|164|54739|8928||
Steenfeld|SH|168|54150|9367||
Steesow|MV|193|53159|11544||
Steffeln|RP|356|50283|6567||
Steffenberg|HE|207|50850|8483||
Steffenshagen|BB|270|53198|12118||
Steffenshagen|MV|292|54105|11822||
Stegelitz|ST|147|52190|11907||
Steigra|ST|300|51300|11667||
Steimbke Lichtenhorst|NI|236|52719|9402||
Steimbke Steimbke|NI|236|52656|9391||
Steimbke Wenden|NI|236|52628|9389||
Steimbke Wendenborstel|NI|236|52647|9435||
Steimke|ST|5|52588|10968||
Stein|SH|167|54417|10267||
Stein-Bockenheim|RP|7|49767|7967||
Stein-Neukirch|RP|369|50676|8055||
Stein-Wingert|RP|369|50722|7741||
Steinalben|RP|335|49317|7650||
Steinau|NI|54|53683|8883||
Steinbach|RP|282|50033|7600||
Steinbach|TH|73|51422|10219||
Steinbach (Taunus)|HE|139|50165|8571||
Steinbach am Donnersberg|RP|66|49600|7950||
Steinbach am Glan|RP|175|49450|7383||
Steinbach am Wald|BY|173|50439|11369||
Steinberg|BY|310|49283|12183||
Steinberg|SN|353|50539|12478||
Steinborn|RP|75|50067|6633||
Steinburg|SH|172|53717|10400||
Steinburg|ST|42|51190|11517||
Steindorf|BY|1|48217|11000||
Steinebach an der Wied|RP|369|50633|7817||
Steinebach/Sieg|RP|4|50733|7817||
Steineberg|RP|356|50183|6917||
Steinefrenz|RP|369|50459|7933||
Steinen|RP|369|50583|7800||
Steineroth|RP|4|50760|7854||
Steinfeld|MV|292|54108|12310||
Steinfeld|SH|169|54600|9750||
Steinfeld (Altmark)|ST|326|52617|11700||
Steinförde|BB|246|53187|13090||
Steinhagen|MV|292|53844|11924||
Steinhausen an der Rottum|BW|29|48017|9967||
Steinheim an der Murr|BW|191|48964|9283||
Steinheuterode|TH|73|51383|10067||
Steinhorst|SH|163|53717|10483||
Steinhöfel|BB|343|53095|13879||
Steinhöfel Arensdorf|BB|249|52433|14250||
Steinhöfel Beerfelde|BB|249|52433|14050||
Steinhöfel Buchholz|BB|249|52417|14117||
Steinhöfel Demnitz|BB|249|52383|14200||
Steinhöfel Gölsdorf|BB|249|52450|14100||
Steinhöfel Hasenfelde|BB|249|52417|14217||
Steinhöfel Heinersdorf|BB|249|52450|14217||
Steinhöfel Jänickendorf|BB|249|52433|14017||
Steinhöfel Neuendorf im Sande|BB|249|52383|14100||
Steinhöfel Schönfelde|BB|249|52467|14050||
Steinhöfel Steinhöfel|BB|249|52400|14167||
Steinhöfel Tempelberg|BB|249|52450|14167||
Steiningen|RP|356|50183|6917||
Steinitz|ST|5|52828|11118||
Steinmocker|MV|354|53860|13434||
Steinpleis|SN|383|50714|12400||
Steinreich|BB|56|51950|13493||
Steinreich Glienig|BB|336|51941|13445||
Steinreich Sellendorf|BB|56|51959|13542||
Steinrode|TH|73|51502|10492||
Steinsberg|RP|284|50333|7950||
Steinsdorf|TH|112|50750|12050||
Steinthaleben|TH|176|51395|11025||
Stelle-Wittenwurth|SH|161|54267|9050||
Stemmen|NI|294|53224|9553||
Stempeda|TH|237|51527|10924||
Stemshorn|NI|62|52450|8367||
Stemwede|NW|216|52417|8450||
Stendell|BB|343|53144|14166||
Stepfershausen|TH|307|50600|10300||
Sterley|SH|163|53617|10817||
Stetten|BW|33|47690|9299||
Stetten|RP|66|49669|8092||
Steuden|ST|300|51419|11766||
Steutz|ST|11|51877|12078||
Steyerberg Deblinghausen|NI|236|52593|8976||
Steyerberg Düdinghausen|NI|236|52579|8971||
Steyerberg Steyerberg|NI|236|52568|9026||
Steyerberg Voigtei|NI|236|52608|8922||
Steyerberg Wellie|NI|236|52576|9079||
Stiege|ST|125|51665|10883||
Stinstedt|NI|54|53661|8972||
Stipsdorf|SH|170|53950|10333||
Stipshausen|RP|31|49850|7283||
Stockem|RP|75|49933|6383||
Stockhausen-Illfurth|RP|369|50647|7988||
Stocksee|SH|170|54090|10342||
Stockum-Püschen|RP|369|50605|7904||
Stoetze|NI|344|53067|10783||
Stolk|SH|169|54600|9550||
Stolpe|BB|246|52661|13259||
Stolpe|MV|193|53359|11738||
Stolpe|MV|354|53867|13567||
Stolpe auf Usedom|MV|354|53867|14000||
Stolpe/Oder|BB|343|52983|14117||
Stoltebüll|SH|169|54700|9883||
Stoltenberg|SH|167|54350|10350||
Stoltenhagen|MV|355|54157|13079||
Stolzenau Anemolter-Schinna|NI|236|52541|9072||
Stolzenau Anemolter-Schinna, Anemolter|NI|236|52545|9070||
Stolzenau Anemolter-Schinna, Schinna|NI|236|52536|9073||
Stolzenau Diethe|NI|236|52474|9008||
Stolzenau Frestorf|NI|236|52486|9004||
Stolzenau Hibben|NI|236|52502|9029||
Stolzenau Holzhausen|NI|236|52521|9057||
Stolzenau Müsleringen|NI|236|52489|9027||
Stolzenau Nendorf|NI|236|52501|8986||
Stolzenau Stolzenau|NI|236|52514|9030||
Stolzenhagen|BB|22|52778|13438||
Stolzenhain|BB|76|51844|13161||
Storbeck-Frankendorf|BB|261|53007|12733||
Storkau|ST|42|51228|11924||
Storkau (Elbe)|ST|326|52617|12000||
Storkow|BB|343|53047|13442||
Storkow (Mark)|BB|249|52224|13896||
Storkow (Mark) Alt Stahnsdorf|BB|249|52283|13883||
Storkow (Mark) Bugk|BB|249|52200|13917||
Storkow (Mark) Groß Eichholz|BB|249|52167|13867||
Storkow (Mark) Groß Schauen|BB|249|52233|13917||
Storkow (Mark) Görsdorf bei Storkow|BB|249|52233|13833||
Storkow (Mark) Kummersdorf|BB|249|52267|13867||
Storkow (Mark) Limsdorf|BB|249|52167|14017||
Storkow (Mark) Schwerin|BB|249|52200|13833||
Storkow (Mark) Selchow|BB|249|52217|13867||
Storkow (Mark) Storkow|BB|249|52250|13933||
Storkow (Mark) Wochowsee|BB|249|52233|13900||
Straach|ST|373|51954|12598||
Straguth|ST|11|52017|12172||
Strahlungen|BY|290|50283|10233||
Strahwalde|SN|115|51029|14724||
Stralendorf|MV|193|53524|11609||
Straubenhardt|BW|81|48847|8543||
Straufhain|TH|136|50358|10704||
Straßberg|ST|125|51616|11049||
Straßenhaus|RP|235|50533|7517||
Straßgräbchen|SN|23|51352|14064||
Streganz|BB|56|52202|13837||
Streithausen|RP|369|50694|7815||
Strenznaundorf|ST|305|51672|11694||
Stresow|ST|147|52257|12016||
Strickscheid|RP|75|50133|6317||
Striegistal|SN|217|50992|13186||
Strohkirchen|MV|193|53396|11316||
Strohn|RP|356|50117|6917||
Stromberg|RP|18|49944|7773||
Strotzbüsch|RP|356|50100|6950||
Strub|BY|25|47625|12974||
Struckum|SH|164|54583|9000||
Strukdorf|SH|170|53917|10483||
Struxdorf|SH|169|54631|9639||
Strübbel|SH|161|54267|8967||
Strüth|RP|284|50133|7883||
Stubben|NI|54|53409|8784||
Stubben|SH|163|53733|10433||
Stubbendorf|MV|209|53950|12814||
Stubbendorf|MV|292|54088|12522||
Stuer|MV|209|53379|12337||
Stumsdorf|ST|11|51616|12064||
Stutensee|BW|149|49097|8490||
Stuttgart Asemwald|BW|329|48726|9193||
Stuttgart Bad Cannstatt|BW|329|48806|9214||
Stuttgart Bergheim|BW|329|48801|9090||
Stuttgart Birkach|BW|329|48708|9211||
Stuttgart Botnang|BW|329|48776|9130||
Stuttgart Burgholzhof|BW|329|48814|9212||
Stuttgart Büsnau|BW|329|48751|9080||
Stuttgart Degerloch|BW|329|48737|9162||
Stuttgart Dürrlewang|BW|329|48720|9118||
Stuttgart Fasanenhof|BW|329|48712|9151||
Stuttgart Flughafen|BW|329|48684|9212||
Stuttgart Frauenkopf|BW|329|48761|9222||
Stuttgart Freiberg|BW|329|48836|9205||
Stuttgart Giebel|BW|329|48807|9089||
Stuttgart Hausen|BW|329|48815|9083||
Stuttgart Hedelfingen|BW|329|48759|9256||
Stuttgart Heumaden|BW|329|48746|9238||
Stuttgart Hoffeld|BW|329|48742|9174||
Stuttgart Hohenheim|BW|329|48712|9211||
Stuttgart Kaltental|BW|329|48738|9129||
Stuttgart Lederberg|BW|329|48753|9243||
Stuttgart Luginsland|BW|329|48793|9258||
Stuttgart Möhringen|BW|329|48726|9146||
Stuttgart Mönchfeld|BW|329|48842|9219||
Stuttgart Münster|BW|329|48821|9220||
Stuttgart Neuwirtshaus|BW|329|48836|9142||
Stuttgart Obertürkheim|BW|329|48765|9268||
Stuttgart Plieningen|BW|329|48701|9211||
Stuttgart Riedenberg|BW|329|48736|9213||
Stuttgart Rohr|BW|329|48717|9106||
Stuttgart Rohracker|BW|329|48762|9262||
Stuttgart Rot|BW|329|48834|9193||
Stuttgart Rotenberg|BW|329|48783|9272||
Stuttgart Schönberg|BW|329|48732|9200||
Stuttgart Sillenbuch|BW|329|48747|9207||
Stuttgart Sommerrain|BW|329|48811|9237||
Stuttgart Sonnenberg|BW|329|48745|9155||
Stuttgart Stammheim|BW|329|48849|9156||
Stuttgart Steckfeld|BW|329|48715|9201||
Stuttgart Stuttgart-Mitte|BW|329|48777|9181||
Stuttgart Stuttgart-Nord|BW|329|48793|9181||
Stuttgart Stuttgart-Ost|BW|329|48778|9214||
Stuttgart Stuttgart-Süd|BW|329|48764|9168||
Stuttgart Stuttgart-West|BW|329|48769|9158||
Stuttgart Uhlbach|BW|329|48776|9279||
Stuttgart Untertürkheim|BW|329|48780|9251||
Stuttgart Vaihingen|BW|329|48728|9112||
Stuttgart Wangen|BW|329|48769|9248||
Stuttgart Weilimdorf|BW|329|48814|9112||
Stuttgart Wolfbusch|BW|329|48812|9112||
Stuttgart Zazenhausen|BW|329|48841|9193||
Stuttgart Zuffenhausen|BW|329|48831|9170||
Stuvenborn|SH|170|53850|10133||
Stöckey|TH|73|51534|10503||
Stördorf|SH|171|53915|9426||
Störkathen|SH|171|53983|9750||
Stücken|BB|269|52245|13079||
Stüdenitz-Schönermark|BB|261|52892|12300||
Stürzelbach|RP|4|50650|7617||
Suckow|MV|193|53310|11971||
Sukow-Marienhof|MV|292|53839|12620||
Sulza|TH|298|50867|11617||
Sulzbach|RP|31|49833|7333||
Sulzbach|RP|284|50303|7752||
Sulzbach-Laufen|BW|314|48967|9850||
Sulzbachtal|RP|148|49517|7667||
Sulzdorf an der Lederhecke|BY|290|50241|10563||
Sulzthal|BY|17|50132|10035||
Sundhausen|TH|347|51167|10717||
Suschow|BB|247|51799|14092||
Suthfeld|NI|306|52358|9389||
Suthfeld Helsinghausen|NI|306|52364|9386||
Suthfeld Kreuzriehe|NI|306|52356|9386||
Suthfeld Riehe|NI|306|52353|9396||
Swisttal|NW|287|50700|6917||
Sydower Fließ|BB|22|52727|13723||
Sylda|ST|206|51678|11426||
Syrgenstein|BY|63|48661|10310||
Söhrewald|HE|150|51206|9578||
Söllichau|ST|373|51635|12647||
Söllingen|NI|132|52090|10925||
Sönnebüll|SH|164|54633|9000||
Sören|SH|168|54200|10017||
Sörth|RP|4|50700|7683||
Sössen|ST|42|51217|12102||
Südbrookmerland|NI|15|53476|7352||
Südbrookmerland Bedekaspel|NI|15|53437|7317||
Südbrookmerland Forlitz-Blaukirchen|NI|15|53423|7322||
Südbrookmerland Moordorf|NI|15|53475|7400||
Südbrookmerland Moorhusen|NI|15|53523|7363||
Südbrookmerland Münkeboe|NI|15|53514|7384||
Südbrookmerland Oldeborg|NI|15|53499|7328||
Südbrookmerland Theene|NI|15|53464|7351||
Südbrookmerland Uthwerdum|NI|15|53482|7337||
Südbrookmerland Victorbur|NI|15|53488|7361||
Südbrookmerland Wiegboldsbur|NI|15|53449|7354||
Süderau|SH|171|53817|9517||
Süderdeich|SH|161|54200|8917||
Süderdorf|SH|161|54217|9350||
Süderende|SH|164|54726|8438||
Süderfahrenstedt|SH|169|54583|9583||
Süderhackstedt|SH|169|54600|9283||
Süderhastedt|SH|161|54049|9208||
Süderheistedt|SH|161|54235|9147||
Süderholz|MV|355|54076|13133||
Süderhöft|SH|164|54383|9233||
Südermarsch|SH|164|54417|9083||
Sülm|RP|75|49917|6567||
Sülzetal|ST|44|52017|11550||
Sülzfeld|TH|307|50523|10360||
Süpplingenburg|NI|132|52251|10910||
Taarstedt|SH|169|54567|9683||
Taben-Rodt|RP|340|49550|6583||
Tackesdorf|SH|168|54183|9483||
Tagewerben|ST|42|51238|11951||
Talkau|SH|163|53575|10571||
Talling|RP|28|49767|6950||
Tangeln|ST|5|52678|11026||
Tanne|ST|125|51698|10722||
Tantow|BB|343|53272|14351||
Tappendorf|SH|168|54104|9694||
Tarbek|SH|170|54050|10267||
Tarthun|ST|305|51932|11473||
Tasdorf|SH|167|54100|10033||
Tastrup|SH|169|54767|9483||
Tastungen|TH|73|51469|10310||
Taubenheim|SN|210|51095|13466||
Tauberrettersheim|BY|380|49494|9937||
Taucha|ST|42|51193|12080||
Tauche Briescht|BB|249|52117|14117||
Tauche Falkenberg|BB|249|52167|14133||
Tauche Giesensdorf|BB|249|52133|14133||
Tauche Görsdorf bei Beeskow|BB|249|52150|14100||
Tauche Kossenblatt|BB|249|52117|14067||
Tauche Lindenberg|BB|249|52200|14133||
Tauche Mittweide|BB|249|52067|14150||
Tauche Ranzig|BB|249|52117|14200||
Tauche Stremmen|BB|249|52133|14167||
Tauche Tauche|BB|249|52150|14167||
Tauche Trebatsch|BB|249|52083|14167||
Tauche Werder|BB|249|52117|14033||
Tauer|BB|321|51900|14450||
Taugwitz|ST|42|51125|11635||
Taugwitz Spielberg|ST|42|51150|11633||
Taugwitz Taugwitz|ST|42|51117|11633||
Tautenburg|TH|298|51000|11717||
Tautendorf|TH|298|50817|11900||
Techelsdorf|SH|168|54217|10050||
Techentin|MV|193|53587|11988||
Teetz-Ganz|BB|261|53025|12508||
Tegau|TH|299|50650|11867||
Tegernau|BW|194|47720|7794||
Tegkwitz|TH|3|50980|12342||
Teichland|BB|321|51806|14444||
Teichwitz|TH|112|50750|12083||
Teldau|MV|193|53333|10827||
Tellig|RP|51|50033|7250||
Telz|BB|56|52245|13494||
Temmels|RP|340|49689|6465||
Temmen-Ringenwalde|BB|343|53080|13742||
Temnitzquell|BB|261|53006|12644||
Temnitztal|BB|261|52857|12637||
Temnitztal Garz|BB|261|52850|12633||
Temnitztal Wildberg|BB|261|52878|12628||
Tensbüttel-Röst|SH|161|54100|9233||
Tensfeld|SH|170|54042|10319||
Terpe|BB|321|51567|14367||
Teschendorf|MV|209|53458|13358||
Teschenmoschel|RP|66|49633|7733||
Tessenow|MV|193|53353|11895||
Tessin bei Boizenburg|MV|193|53400|10850||
Tessin bei Wittenburg|MV|193|53567|11033||
Testorf-Steinfort|MV|239|53777|11270||
Tetenbüll|SH|164|54352|8828||
Tetenhusen|SH|169|54350|9500||
Tettau|BB|247|51433|13733||
Teusin|MV|209|53861|13149||
Teutleben|TH|110|50945|10562||
Tewswoos|MV|193|53229|11202||
Thaden|SH|168|54102|9425||
Thaining|BY|180|47973|10958||
Thalhausen|RP|235|50500|7583||
Thallichtenberg|RP|175|49558|7351||
Thalwenden|TH|73|51350|10050||
Thalwinkel|ST|42|51223|11608||
Thandorf|MV|239|53759|10823||
Theeßen|ST|147|52240|12049||
Theilenhofen|BY|365|49082|10853||
Theisbergstegen|RP|175|49521|7333||
Thelkow|MV|292|54036|12560||
Themesgrund|BB|76|51767|13250||
Theres|BY|127|50011|10428||
Thesenvitz|MV|355|54450|13390||
Thielbeer|ST|5|52846|11482||
Thierschneck|TH|298|51033|11767||
Thiessow|MV|355|54277|13716||
Thießen|ST|373|51956|12299||
Thonhausen|TH|3|50833|12317||
Thulendorf|MV|292|54095|12303||
Thumby|SH|168|54583|9917||
Thurland|ST|11|51716|12222||
Thyrow|BB|336|52253|13240||
Thörlingen|RP|282|50133|7533||
Thörnich|RP|340|49833|6833||
Thümmlitzwalde|SN|184|51182|12918||
Thüringenhausen|TH|176|51267|10800||
Thürkow|MV|292|53825|12562||
Tiefenbach|BW|29|48083|9650||
Tiefenbach|BY|47|49433|12583||
Tiefenbach|BY|263|48624|13400||
Tiefenbach|RP|282|49938|7544||
Tiefenbach|SN|217|50862|12829||
Tiefensee|BB|22|52680|13836||
Tiefenthal|RP|16|49539|8104||
Tiefenthal|RP|18|49750|7900||
Tielen|SH|169|54283|9333||
Tielenhemme|SH|161|54267|9367||
Tietzow|BB|126|52712|12934||
Tilleda|ST|206|51420|11141||
Tinningstedt|SH|164|54817|8933||
Tissa|TH|298|50850|11750||
Tiste|NI|294|53283|9533||
Titting|BY|74|48997|11212||
Toddin|MV|193|53419|11138||
Todenroth|RP|282|49967|7350||
Tonna|TH|110|51075|10733||
Tonndorf|TH|364|50889|11204||
Topfstedt|TH|176|51267|10967||
Torgelow am See|MV|209|53567|12783||
Torgelow-Holländerei|MV|354|53675|14035||
Tornau|ST|11|51718|12182||
Tornau|ST|373|51638|12589||
Tornitz|ST|305|51930|11848||
Tornow|BB|246|53063|13288||
Tosterglope|NI|197|53210|10819||
Tottleben|TH|347|51167|10750||
Traisen|RP|18|49817|7817||
Tramm|MV|193|53522|11648||
Tramm|SH|163|53564|10612||
Trantow|MV|354|53980|13197||
Trassenheide|MV|354|54085|13865||
Trautenstein|ST|125|51687|10786||
Travenbrück|SH|172|53850|10333||
Travenhorst|SH|170|54017|10450||
Traventhal|SH|170|53900|10317||
Trebbichau an der Fuhne|ST|11|51650|11967||
Trebbus|BB|76|51692|13521||
Trebel|NI|196|53000|11317||
Treben|TH|3|51050|12417||
Trebitz|ST|373|51752|12751||
Trebnitz|ST|42|51094|12066||
Trebra|TH|176|51283|10983||
Trechwitz|BB|269|52366|12719||
Tremmen|BB|126|52530|12818||
Tremsdorf|BB|269|52270|13120||
Trennewurth|SH|161|54000|9033||
Trent|MV|355|54521|13256||
Treplin|BB|218|52400|14400||
Treseburg|ST|125|51716|10971||
Triebischtal|SN|210|51089|13418||
Triefenstein|BY|200|49801|9607||
Trierscheid|RP|0|50350|6817||
Triglitz|BB|270|53217|12100||
Trimbs|RP|208|50317|7300||
Trimport|RP|75|49917|6583||
Trinum|ST|11|51773|11911||
Trockenborn-Wolfersdorf|TH|298|50783|11700||
Troistedt|TH|364|50933|11250||
Tromsdorf|ST|42|51116|11482||
Trostadt|TH|136|50465|10641||
Trostberg|BY|338|48018|12535||
Tryppehna|ST|147|52166|11913||
Tröbitz|BB|76|51600|13433||
Tröbnitz|TH|298|50833|11733||
Tröchtelborn|TH|110|51000|10817||
Tröglitz|ST|42|51056|12179||
Tröndel|SH|167|54333|10517||
Trügleben|TH|110|50951|10631||
Tschirn|BY|173|50400|11450||
Tunau|BW|194|47786|7924||
Turnow-Preilack|BB|321|51875|14408||
Twedt|SH|169|54600|9683||
Twieflingen|NI|132|52125|10917||
Twist|NI|79|52656|7106||
Twistetal|HE|357|51321|8955||
Tylsen|ST|5|52816|11033||
Tömmelsdorf|TH|299|50717|11867||
Töpchin|BB|56|52172|13577||
Töplitz|BB|269|52417|12794||
Tüchen|BB|270|53062|12093||
Tümlauer Koog|SH|164|54350|8683||
Türkendorf|BB|321|51591|14458||
Tüttleben|TH|110|50946|10788||
Tützpatz|MV|209|53724|13144||
Uchtdorf|ST|326|52415|11745||
Uckerfelde|BB|343|53258|13967||
Uckerland|BB|343|53457|13781||
Udestedt|TH|333|51050|11133||
Udler|RP|356|50133|6883||
Uebigau-Wahrenbrück|BB|76|51517|13333||
Uelitz|MV|193|53477|11437||
Uelsby|SH|169|54633|9600||
Uelvesbüll|SH|164|54415|8924||
Uersfeld|RP|356|50250|7017||
Uetz|ST|326|52383|11850||
Uetz-Paaren|BB|268|52473|12938||
Ueß|RP|356|50250|6933||
Uhler|RP|282|50083|7433||
Uhlstädt-Kirchhasel|TH|301|50759|11432||
Uhrsleben|ST|44|52201|11264||
Ullersdorf|BB|56|52038|14368||
Ulm Jungingen|BW|345|48446|9989||
Ulmet|RP|175|49583|7450||
Ulsnis|SH|169|54567|9750||
Ulzigerode|ST|206|51681|11367||
Ummanz|MV|355|54443|13212||
Ummerstadt|TH|136|50259|10812||
Umpferstedt|TH|364|50942|11424||
Undeloh|NI|124|53197|9976||
Unkenbach|RP|66|49717|7750||
Unsleben|BY|290|50379|10253||
Unstruttal|TH|347|51264|10447||
Unterbodnitz|TH|298|50817|11650||
Unterellen|TH|360|50966|10160||
Unterjeckenbach|RP|175|49667|7483||
Unterkaka|ST|42|51090|11967||
Unterkatz|TH|307|50620|10257||
Untermarchtal|BW|2|48239|9610||
Unterrißdorf|ST|206|51519|11598||
Unterroth|BY|227|48196|10171||
Unterschwaningen|BY|12|49080|10622||
Unterschönau|TH|307|50717|10583||
Untershausen|RP|369|50400|7850||
Unterspreewald|BB|56|52091|13890||
Unterstadion|BW|2|48203|9688||
Unterwachingen|BW|2|48203|9644||
Unterwaldhausen|BW|272|47900|9467||
Unterweid|TH|307|50610|10061||
Unterweißbach|TH|301|50614|11167||
Unzenberg|RP|282|49970|7440||
Upahl|MV|239|53820|11216||
Uphusum|SH|164|54850|8850||
Uplengen|NI|183|53306|7751||
Upost|MV|209|53880|12918||
Uppershausen|RP|75|50033|6317||
Urbach|RP|235|50558|7583||
Urbach|TH|237|51480|10901||
Urbar|RP|282|50133|7717||
Urfeld, Oberbayern|BY|19|47617|11350||
Urleben|TH|347|51150|10783||
Urmersbach|RP|51|50250|7133||
Urnshausen|TH|360|50735|10174||
Urschmitt|RP|51|50117|7067||
Usch|RP|75|50100|6600||
Userin|MV|209|53339|12980||
Utarp|NI|374|53617|7483||
Utecht|MV|239|53768|10771||
Utenbach|ST|42|51066|11865||
Utendorf|TH|307|50617|10433||
Utersum|SH|164|54714|8406||
Uthausen|ST|373|51765|12557||
Utscheid|RP|75|50000|6350||
Utzberg|TH|364|50977|11191||
Utzedel|MV|209|53858|13117||
Utzenfeld|BW|194|47800|7917||
Utzenhain|RP|282|50133|7633||
Utzerath|RP|356|50217|6933||
Vaalermoor|SH|171|53985|9339||
Vachdorf|TH|307|50526|10537||
Vahlberg|NI|375|52133|10717||
Vahlbruch|NI|142|51921|9341||
Vahlde|NI|294|53185|9632||
Vahldorf|ST|44|52257|11499||
Valfitz|ST|5|52764|11119||
Valluhn|MV|193|53526|10843||
Valwig|RP|51|50150|7217||
Varchentin|MV|209|53584|12860||
Varel Altjührden|NI|99|53357|8084||
Varel Borgstede|NI|99|53395|8092||
Varel Büppel|NI|99|53369|8141||
Varel Dangast|NI|99|53446|8119||
Varel Dangastermoor|NI|99|53414|8103||
Varel Grünenkamp|NI|99|53348|8049||
Varel Hohelucht|NI|99|53365|8172||
Varel Hohenberge|NI|99|53392|8170||
Varel Jeringhave|NI|99|53408|8065||
Varel Jethausen|NI|99|53379|8161||
Varel Langendamm|NI|99|53400|8113||
Varel Moorhausen|NI|99|53423|8132||
Varel Neudorf|NI|99|53353|8162||
Varel Neuenwege|NI|99|53352|8133||
Varel Obenstrohe|NI|99|53373|8102||
Varel Rallenbüschen|NI|99|53414|8119||
Varel Rosenberg|NI|99|53341|8120||
Varel Seghorn|NI|99|53387|8057||
Varel Streek|NI|99|53388|8155||
Varel Varel|NI|99|53347|8144||
Varel Winkelsheide|NI|99|53400|8089||
Vastorf|NI|197|53198|10546||
Vatterode|ST|206|51599|11432||
Veelböken|MV|239|53749|11183||
Vehlin|BB|270|52957|12139||
Vehlitz|ST|147|52106|11880||
Vehlow|BB|270|53012|12319||
Veitsrodt|RP|31|49756|7301||
Veldenz|RP|28|49889|7022||
Vellahn|MV|193|53401|10967||
Velsdorf|ST|44|52407|11247||
Veltheim|ST|125|52035|10745||
Vendersheim|RP|7|49866|8069||
Venningen|RP|334|49282|8174||
Ventschow|MV|239|53788|11580||
Vettin|BB|270|53033|12171||
Vielank|MV|193|53236|11140||
Vielbach|RP|369|50511|7772||
Vielist|MV|209|53554|12639||
Vielitz|BB|261|52934|13016||
Vienau|ST|5|52708|11483||
Vierden|NI|294|53333|9500||
Vierherrenborn|RP|340|49600|6667||
Vierhöfen|NI|124|53267|10217||
Vieritz|BB|126|52525|12256||
Vierkirchen|SN|115|51193|14748||
Vierlinden|BB|218|52515|14314||
Vierlinden Alt Rosenthal|BB|218|52547|14277||
Vierlinden Diedersdorf|BB|218|52512|14331||
Vierlinden Friedersdorf|BB|218|52510|14399||
Vierlinden Görlsdorf|BB|218|52530|14311||
Vierlinden Marxdorf|BB|218|52483|14280||
Vierlinden Neuentempel|BB|218|52502|14326||
Vierlinden Worin|BB|218|52521|14275||
Vierraden|BB|343|53097|14293||
Viesecke|BB|270|53013|12028||
Vietmannsdorf|BB|343|53050|13530||
Vietznitz|BB|126|52728|12626||
Vinzelberg|ST|326|52550|11617||
Vippachedelhausen|TH|364|51081|11209||
Vipperow|MV|209|53326|12689||
Virneburg|RP|208|50350|7083||
Vissum|ST|5|52820|11356||
Vitense|MV|239|53808|11054||
Vitzenburg|ST|300|51302|11568||
Vogelsang|BB|249|52182|14664||
Vogelsang-Warsin|MV|354|53733|14175||
Vogelsberg|TH|333|51133|11250||
Vogelsdorf|ST|125|52012|10900||
Vogtländisches Oberland|SN|353|50592|12092||
Vogtländisches Oberland|TH|112|50592|12092||
Voigtsdorf|MV|209|53558|13650||
Volgfelde|ST|326|52559|11640||
Volkerode|TH|73|51267|10067||
Volkerzen|RP|4|50717|7683||
Volkesfeld|RP|208|50400|7150||
Volkmannsdorf|TH|299|50611|11732||
Vollenborn|TH|176|51350|10500||
Vollersroda|TH|364|50936|11331||
Vollerwiek|SH|164|54291|8798||
Vollmersbach|RP|31|49733|7317||
Vollmershain|TH|3|50850|12300||
Vollmersweiler|RP|106|49065|8077||
Vollrathsruhe|MV|209|53644|12488||
Vollstedt|SH|164|54617|9033||
Volsemenhusen|SH|161|53967|9083||
Vorbeck|MV|292|53908|12071||
Vorderweidenthal|RP|334|49133|7883||
Völkersweiler|RP|334|49167|7933||
Völschow|MV|354|53878|13336||
Wachenheim|RP|7|49608|8228||
Wachow|BB|126|52534|12757||
Wachsenburggemeinde|TH|144|50857|10883||
Wachstedt|TH|73|51300|10250||
Wackerow|MV|354|54104|13345||
Wackersleben|ST|44|52070|11018||
Waddeweitz|NI|196|53000|10967||
Waddeweitz Bischof|NI|196|52977|10968||
Waddeweitz Diahren|NI|196|52978|11006||
Waddeweitz Dickfeitzen|NI|196|52987|10939||
Waddeweitz Dommatzen|NI|196|52998|10948||
Waddeweitz Gohlau|NI|196|53017|10926||
Waddeweitz Groß Gaddau|NI|196|52982|10981||
Waddeweitz Hohenvolkfien|NI|196|53008|10903||
Waddeweitz Kiefen|NI|196|52992|10964||
Waddeweitz Klein Gaddau|NI|196|52983|10988||
Waddeweitz Kröte|NI|196|52994|10930||
Waddeweitz Kukate|NI|196|52997|10982||
Waddeweitz Maddau|NI|196|53013|10962||
Waddeweitz Marlin|NI|196|52998|11018||
Waddeweitz Salderatzen|NI|196|52986|11010||
Waddeweitz Sareitz|NI|196|53024|10958||
Waddeweitz Schlanze|NI|196|52979|10982||
Waddeweitz Waddeweitz|NI|196|52996|10958||
Waddeweitz Wittfeitzen|NI|196|53011|10947||
Waddeweitz Wittfeitzen, Groß Wittfeitzen|NI|196|53015|10946||
Waddeweitz Wittfeitzen, Klein Wittfeitzen|NI|196|53008|10947||
Waddeweitz Zebelin|NI|196|52993|11010||
Wagenhausen|RP|51|50150|6983||
Wagersrott|SH|169|54667|9800||
Wagun|MV|209|53868|12819||
Wahlbach|RP|282|50000|7600||
Wahlenau|RP|282|49900|7250||
Wahlhausen|TH|73|51300|9983||
Wahlheim|RP|7|49718|8106||
Wahlrod|RP|369|50650|7717||
Wahlsburg|NI|240|51633|9592||
Wahlsdorf|BB|336|51956|13328||
Wahlstorf|MV|193|53361|12096||
Wahlstorf|SH|167|54200|10317||
Wahns|TH|307|50633|10300||
Wahnwegen|RP|175|49485|7376||
Wahrenberg|ST|326|52984|11677||
Waigandshain|RP|369|50645|8085||
Wainsdorf|BB|76|51409|13507||
Wakendorf I|SH|172|53867|10367||
Wakendorf II|SH|170|53783|10083||
Walbeck|ST|44|52279|11065||
Walbeck|ST|206|51665|11471||
Wald|BY|259|47723|10558||
Waldachtal|BW|97|48500|8567||
Waldau|ST|42|51064|11934||
Waldbronn|BW|149|48918|8492||
Waldbrunn|BW|226|49459|9092||
Walddorfhäslach|BW|280|48587|9181||
Walddrehna|BB|56|51778|13627||
Waldeck|TH|298|50917|11783||
Waldesch|RP|208|50283|7550||
Waldgrehweiler|RP|66|49667|7733||
Waldhambach|RP|334|49167|7983||
Waldhof-Falkenstein|RP|75|49967|6183||
Waldhufen|SN|115|51233|14792||
Waldkirchen/Erzgebirge|SN|86|50767|13117||
Waldlaubersheim|RP|18|49940|7749||
Waldleiningen|RP|148|49400|7883||
Waldmühlen|RP|369|50583|8067||
Waldorf|RP|0|50483|7233||
Waldrohrbach|RP|334|49167|7967||
Waldsolms|HE|178|50417|8517||
Waldweiler|RP|340|49617|6800||
Walhausen|RP|51|50033|7283||
Walkendorf|MV|292|53952|12551||
Walksfelde|SH|163|53633|10583||
Wallbach|TH|307|50633|10400||
Wallen|SH|161|54283|9267||
Wallenborn|RP|356|50150|6717||
Wallendorf|RP|75|49876|6289||
Wallersheim|RP|75|50203|6528||
Wallhalben|RP|335|49317|7522||
Wallsbüll|SH|169|54776|9237||
Wallscheid|RP|28|50100|6883||
Wallstawe|ST|5|52800|11017||
Wallwitz|ST|147|52119|11914||
Walow|MV|209|53420|12466||
Walpernhain|TH|298|51017|11950||
Walsdorf|RP|356|50283|6717||
Walshausen|RP|335|49217|7483||
Walsheim|RP|334|49237|8127||
Walsleben|BB|261|52938|12664||
Walsleben|ST|326|52756|11856||
Waltenhausen|BY|117|48190|10365||
Walternienburg|ST|11|51967|11939||
Walterschen|RP|4|50683|7567||
Waltersdorf|BB|56|52362|13556||
Waltersdorf|SN|115|50870|14650||
Waltersdorf|TH|298|50833|11750||
Walting|BY|74|48917|11300||
Walzbachtal|BW|149|49026|8586||
Wangelau|SH|163|53450|10550||
Wangelnstedt|NI|142|51867|9683||
Wangen|ST|42|51270|11546||
Wangenheim|TH|110|51020|10624||
Wangerland|NI|99|53658|7923||
Wangerland Hohenkirchen|NI|99|53663|7916||
Wangerland Hooksiel|NI|99|53630|8028||
Wangerland Minsen|NI|99|53706|7969||
Wangerland Tettens|NI|99|53638|7883||
Wangerland Waddewarden|NI|99|53608|7954||
Wannefeld|ST|5|52439|11449||
Wansdorf|BB|126|52640|13087||
Wanzer|ST|326|52992|11606||
Wapelfeld|SH|168|54083|9600||
Warberg|NI|132|52181|10920||
Warder|SH|168|54217|9883||
Warlin|MV|209|53574|13394||
Warlitz|MV|193|53378|11149||
Warlow|MV|193|53345|11405||
Warmsroth|RP|18|49950|7783||
Warnau|SH|167|54183|10167||
Warnau|ST|326|52740|12191||
Warnkenhagen|MV|292|53841|12454||
Warnow|MV|239|53888|11211||
Warnstedt|ST|125|51774|11058||
Warpe|NI|236|52733|9100||
Warrenzin|MV|209|53899|12948||
Warringholz|SH|171|54083|9467||
Warsow|BB|126|52711|12643||
Warsow|MV|193|53531|11304||
Wartenberg|HE|352|50617|9450||
Wartenberg-Rohrbach|RP|66|49528|7853||
Wartenburg|ST|373|51810|12779||
Wartin|BB|343|53251|14157||
Warwerort|SH|161|54150|8900||
Warza|TH|110|51000|10683||
Waschow|MV|193|53522|11012||
Wasdow|MV|292|53996|12768||
Wasenbach|RP|284|50317|7967||
Wasserburg (Bodensee)|BY|189|47567|9633||
Wasserthaleben|TH|176|51250|10883||
Wattendorf|BY|21|50033|11126||
Watzerath|RP|75|50183|6367||
Watzkendorf|MV|209|53391|13314||
Wawern|RP|75|50117|6483||
Wawern|RP|340|49650|6550||
Waßmannsdorf|BB|336|52367|13467||
Webau|ST|42|51174|12074||
Weberstedt|TH|347|51108|10511||
Wechmar|TH|110|50894|10777||
Wedderstedt|ST|125|51840|11244||
Wedemark|NI|276|52541|9743||
Wedendorf|MV|239|53776|11115||
Wedlitz|ST|305|51863|11778||
Weede|SH|170|53923|10371||
Weenzen|NI|137|52033|9667||
Weesby|SH|169|54833|9150||
Wegenstedt|ST|44|52387|11200||
Wehnde|TH|73|51483|10317||
Wehrbleck|NI|62|52629|8690||
Wehretal|HE|366|51150|10000||
Wehrhain|BB|76|51721|13419||
Weickelsdorf|ST|42|51050|11954||
Weiden|RP|31|49817|7300||
Weidenbach|RP|284|50150|7883||
Weidenbach|RP|356|50133|6717||
Weidenberg|BY|24|49942|11722||
Weidenhahn|RP|369|50547|7834||
Weiding|BY|310|49483|12567||
Weidingen|RP|75|50017|6383||
Weigenheim|BY|232|49576|10264||
Weilar|TH|360|50767|10150||
Weilen unter den Rinnen|BW|381|48190|8765||
Weiler|RP|51|50150|7083||
Weiler|RP|208|50317|7117||
Weiler bei Monzingen|RP|18|49800|7567||
Weilrod|HE|139|50333|8417||
Weimar|HE|207|50754|8696||
Weingarten|TH|110|50974|10539||
Weinolsheim|RP|204|49816|8273||
Weinstadt|BW|278|48809|9377||
Weinähr|RP|284|50323|7847||
Weira|TH|299|50700|11717||
Weischütz|ST|42|51221|11705||
Weisenheim am Berg|RP|16|49513|8154||
Weisenheim am Sand|RP|16|49518|8248||
Weissach im Tal|BW|278|48930|9477||
Weitendorf|MV|193|53718|11749||
Weitendorf|MV|292|53899|12277||
Weitenhagen|MV|355|54227|12787||
Weitersbach|RP|31|49867|7317||
Weitersborn|RP|18|49850|7533||
Weitersweiler|RP|66|49617|8000||
Weixdorf|SN|68|51148|13798||
Weißbach|TH|298|50817|11783||
Weißenborn|HE|366|51125|10116||
Weißenborn|ST|42|51030|11996||
Weißenborn/Erzgebirge|SN|217|50867|13417||
Weißendorf|TH|112|50683|12000||
Weißenschirmbach|ST|300|51314|11551||
Weißewarte|ST|326|52466|11875||
Weißig am Raschütz|SN|210|51346|13656||
Welbsleben|ST|206|51707|11424||
Welcherath|RP|356|50317|6967||
Welchweiler|RP|175|49583|7500||
Welfesholz|ST|206|51638|11566||
Welgesheim|RP|204|49883|7967||
Welkenbach|RP|369|50633|7726||
Wellen|RP|340|49667|6433||
Wellheim|BY|74|48820|11089||
Welling|RP|208|50333|7317||
Welmbüttel|SH|161|54200|9250||
Welschenbach|RP|208|50367|7067||
Welschneudorf|RP|369|50373|7798||
Welsow|BB|343|53069|14002||
Welt|SH|164|54302|8795||
Welterod|RP|284|50133|7883||
Weltersburg|RP|369|50532|7961||
Wembach|BW|194|47772|7887||
Wenddorf|ST|44|52383|11746||
Wendemark|ST|326|52859|11924||
Wendisch Baggendorf|MV|355|54074|12943||
Wendisch Priborn|MV|193|53339|12272||
Wendisch Waren|MV|193|53574|12130||
Wendorf|MV|193|53669|11664||
Wengelsdorf|ST|42|51281|12042||
Wennbüttel|SH|161|54133|9333||
Wenningstedt|SH|164|54936|8330||
Wensickendorf|BB|246|52755|13377||
Wensin|SH|170|53983|10417||
Wentorf|SH|163|53675|10474||
Wenze|ST|5|52564|11133||
Wenzlow|BB|269|52300|12450||
Werben (Elbe)|ST|326|52867|11983||
Werbig|BB|218|52562|14385||
Werchau|BB|76|51778|13319||
Werchow|BB|247|51726|13956||
Werder|BB|218|52520|13944||
Werder|MV|193|53501|12008||
Werder|MV|209|53716|13357||
Werdum|NI|374|53658|7719||
Werenzhain|BB|76|51655|13532||
Werkhausen|RP|4|50733|7533||
Werlaburgdorf|NI|375|52050|10537||
Werle|MV|193|53263|11675||
Wernburg|TH|299|50678|11602||
Werningshausen|TH|333|51140|11001||
Wernsdorf|BB|56|52369|13703||
Wernstedt|ST|5|52645|11339||
Weroth|RP|369|50460|7948||
Werschen|ST|42|51135|12058||
Wershofen|RP|0|50445|6813||
Werther|TH|237|51467|10750||
Wesenberg|SH|172|53833|10550||
Wesendorf|BB|246|52983|13380||
Wespen|ST|305|51959|11828||
Wesselburener-Deichhausen|SH|161|54167|8933||
Wesselburenerkoog|SH|161|54250|8883||
Wessin|MV|193|53572|11731||
Westdorf|ST|305|51736|11435||
Westenbrügge|MV|292|54044|11737||
Westenfeld|TH|136|50431|10496||
Westerau|SH|172|53778|10488||
Westerborstel|SH|161|54233|9283||
Westerdeichstrich|SH|161|54162|8864||
Westerhever|SH|164|54382|8677||
Westerholz|SH|169|54817|9667||
Westermoor|SH|171|53914|9624||
Westerngrund|BY|13|50100|9250||
Westernohe|RP|369|50589|8100||
Westerrade|SH|170|53933|10450||
Westertimke|NI|294|53237|9131||
Westerwalsede|NI|294|53033|9367||
Westfeld|NI|137|52050|9917||
Westgreußen|TH|176|51239|10919||
Westhausen|TH|110|51017|10683||
Westhausen|TH|136|50316|10662||
Westoverledingen|NI|183|53169|7461||
Westre|SH|164|54850|8983||
Wethau|ST|42|51137|11857||
Wettelrode|ST|206|51516|11287||
Wettenberg|HE|107|50617|8650||
Wettlingen|RP|75|49933|6400||
Wettringen|BY|12|49258|10157||
Wettrup|NI|79|52589|7599||
Wettstetten|BY|74|48822|11414||
Weyer|RP|284|50183|7717||
Weyhe|NI|62|52989|8831||
Weyher in der Pfalz|RP|334|49267|8085||
Wichmar|TH|298|51033|11683||
Wickenrodt|RP|31|49817|7350||
Wickerode|ST|206|51476|11132||
Wickerstedt|TH|364|51060|11542||
Wiebelsdorf|TH|112|50716|11950||
Wiebelsheim|RP|282|50083|7633||
Wiebendorf|MV|193|53403|10822||
Wieblitz-Eversdorf|ST|5|52809|11089||
Wieck|MV|355|54409|12581||
Wied|RP|369|50639|7757||
Wieden|BW|194|47841|7882||
Wiedenborstel|SH|171|54044|9761||
Wiedenzhausen|BY|55|48300|11239||
Wiegendorf|TH|364|50983|11433||
Wieglitz|ST|44|52358|11324||
Wielen|NI|111|52550|6717||
Wielenbach|BY|362|47874|11159||
Wiemerstedt|SH|161|54267|9117||
Wiendorf|MV|292|53946|12150||
Wiendorf|ST|305|51714|11808||
Wienrode|ST|125|51765|10973||
Wiepke|ST|5|52600|11332||
Wierschem|RP|208|50226|7352||
Wiersdorf|RP|75|50000|6450||
Wiershop|SH|163|53433|10450||
Wies|BW|194|47748|7768||
Wiesbach|RP|335|49333|7450||
Wiesbaum|RP|356|50341|6673||
Wiesemscheid|RP|0|50333|6883||
Wiesenbach|BY|117|48267|10333||
Wiesenbronn|BY|156|49750|10300||
Wiesenfeld|TH|73|51269|10109||
Wiesengrund|BB|321|51697|14553||
Wiesenthal|TH|360|50700|10167||
Wiesenttal|BY|91|49800|11267||
Wieserode|ST|125|51685|11333||
Wieseth|BY|12|49167|10483||
Wieskau|ST|11|51648|11936||
Wieslet|BW|194|47688|7798||
Wiesmoor Marcardsmoor|NI|15|53461|7714||
Wiesmoor Voßbarg|NI|15|53389|7694||
Wiesmoor Wiesederfehn|NI|15|53433|7760||
Wiesmoor Wiesmoor|NI|15|53414|7736||
Wiesmoor Zwischenbergen|NI|15|53367|7682||
Wiesweiler|RP|175|49633|7567||
Wietstock|MV|354|53713|13790||
Wildau|BB|56|52317|13633||
Wildberg|BB|76|51783|13317||
Wildberg|MV|209|53652|13124||
Wildeck|HE|135|50950|9983||
Wildenbruch|BB|269|52283|13062||
Wildenbörten|TH|3|50917|12283||
Wildenfels Härtensdorf|SN|383|50676|12609||
Wildenfels Schönau|SN|383|50657|12576||
Wildenfels Wiesen|SN|383|50644|12556||
Wildenfels Wiesenburg|SN|383|50646|12564||
Wildenfels Wildenfels|SN|383|50678|12589||
Wildenspring|TH|144|50600|11067||
Wildetaube|TH|112|50717|12117||
Wilhelmsburg|MV|354|53642|13858||
Wilhelmsdorf|TH|299|50630|11550||
Wilhelmshorst|BB|269|52332|13062||
Willenscharen|SH|171|54017|9800||
Willerstedt|TH|364|51090|11453||
Willingen|RP|369|50668|8088||
Willmars|BY|290|50500|10250||
Willmenrod|RP|369|50541|7981||
Willroth|RP|4|50569|7528||
Willwerscheid|RP|28|50033|6933||
Wilmersdorf|BB|22|52664|13687||
Wilmersdorf|BB|270|53162|12307||
Wilmersdorf|BB|343|53111|13906||
Wilmshagen|MV|355|54168|13172||
Wilschdorf|SN|68|51122|13722||
Wilsecker|RP|75|50017|6583||
Wilsleben|ST|305|51800|11426||
Wilzenberg-Hußweiler|RP|31|49700|7217||
Wimbach|RP|0|50367|6917||
Windberge|ST|326|52524|11714||
Windbergen|SH|161|54050|9117||
Windeck|NW|287|50791|7568||
Windehausen|TH|237|51466|10873||
Winden|RP|284|50333|7833||
Winden im Elztal|BW|78|48144|8047||
Windorf|BY|263|48624|13222||
Winkel|RP|356|50150|6950||
Winkel|ST|206|51404|11464||
Winkelbach|RP|369|50650|7733||
Winkelsett|NI|252|52867|8533||
Winkelstedt|ST|5|52678|11317||
Winnemark|SH|168|54617|9917||
Winnen|RP|369|50573|8012||
Winnerath|RP|0|50429|6877||
Winnert|SH|164|54433|9200||
Winnigstedt|NI|375|52066|10769||
Winringen|RP|75|50150|6417||
Winseldorf|SH|171|53944|9606||
Winsen|SH|170|53833|10017||
Winterbach|BY|117|48467|10483||
Winterbach|RP|18|49867|7633||
Winterbach|RP|335|49303|7473||
Winterborn|RP|66|49750|7867||
Winterburg|RP|18|49867|7650||
Winterfeld|ST|5|52740|11245||
Winterrieden|BY|348|48121|10226||
Winterscheid|RP|75|50233|6250||
Wintersheim|RP|204|49779|8280||
Winterspelt|RP|75|50217|6217||
Winterwerb|RP|284|50236|7739||
Wintrich|RP|28|49883|6950||
Wintzingerode|TH|73|51443|10334||
Winzenburg|NI|137|51933|9933||
Wipfratal|TH|144|50783|11000||
Wippingen|NI|79|52923|7407||
Wirft|RP|0|50367|6867||
Wirfus|RP|51|50200|7200||
Wirscheid|RP|369|50467|7667||
Wirschweiler|RP|31|49767|7167||
Wisch|SH|164|54417|9150||
Wisch|SH|167|54411|10343||
Wischroda|ST|42|51164|11552||
Wismar, Mecklenburg|MV|239|53888|11462||
Witsum|SH|164|54700|8441||
Wittbek|SH|164|54467|9200||
Wittdün|SH|164|54627|8389||
Wittenbeck|MV|292|54123|11788||
Wittenbergen|SH|171|53934|9686||
Wittenborn|SH|170|53922|10221||
Wittenmoor|ST|326|52545|11690||
Wittgendorf|ST|42|50977|12195||
Wittgendorf|TH|301|50600|11233||
Wittgert|RP|369|50500|7700||
Wittibreut|BY|296|48329|12987||
Wittighausen|BW|201|49619|9842||
Wittlingen|BW|194|47655|7651||
Wittmannsdorf-Bückchen|BB|56|52067|14050||
Wittmoldt|SH|167|54167|10367||
Wittmund Ardorf|NI|374|53535|7690||
Wittmund Asel|NI|374|53576|7821||
Wittmund Berdum|NI|374|53629|7806||
Wittmund Blersum|NI|374|53597|7744||
Wittmund Burhafe|NI|374|53599|7707||
Wittmund Buttforde|NI|374|53621|7726||
Wittmund Carolinensiel|NI|374|53691|7801||
Wittmund Eggelingen|NI|374|53606|7835||
Wittmund Funnix|NI|374|53631|7784||
Wittmund Hovel|NI|374|53533|7729||
Wittmund Leerhafe|NI|374|53528|7779||
Wittmund Uttel|NI|374|53589|7774||
Wittmund Willen|NI|374|53560|7732||
Wittmund Wittmund|NI|374|53558|7692||
Wittstock/Dosse|BB|261|53155|12487||
Wittstock/Dosse Berlinchen|BB|261|53217|12583||
Wittstock/Dosse Christdorf|BB|261|53083|12467||
Wittstock/Dosse Dossow|BB|261|53117|12533||
Wittstock/Dosse Dranse|BB|261|53200|12617||
Wittstock/Dosse Fretzdorf|BB|261|53067|12550||
Wittstock/Dosse Freyenstein|BB|261|53283|12350||
Wittstock/Dosse Gadow|BB|261|53117|12617||
Wittstock/Dosse Goldbeck|BB|261|53133|12517||
Wittstock/Dosse Groß Haßlow|BB|261|53183|12550||
Wittstock/Dosse Herzsprung|BB|261|53067|12467||
Wittstock/Dosse Königsberg|BB|261|53067|12433||
Wittstock/Dosse Niemerlang|BB|261|53250|12350||
Wittstock/Dosse Rossow|BB|261|53050|12567||
Wittstock/Dosse Schweinrich|BB|261|53183|12633||
Wittstock/Dosse Sewekow|BB|261|53250|12650||
Wittstock/Dosse Wulfersdorf|BB|261|53250|12433||
Wittstock/Dosse Zempow|BB|261|53217|12733||
Wittstock/Dosse Zootzen|BB|261|53133|12583||
Witzeeze|SH|163|53452|10608||
Witzin|MV|193|53723|11921||
Witzleben|TH|144|50817|11117||
Witzwort|SH|164|54400|8983||
Wißmannsdorf|RP|75|49983|6450||
Wobbenbüll|SH|164|54533|9000||
Woggersin|MV|209|53608|13231||
Wohlde|SH|169|54406|9299||
Wohlmirstedt|ST|42|51248|11462||
Wohlsborn|TH|364|51033|11367||
Wohlsdorf|ST|305|51764|11865||
Wohnste|NI|294|53350|9533||
Wohratal|HE|207|50938|8933||
Wokuhl-Dabelow|MV|209|53267|13200||
Wolde|MV|209|53680|13082||
Woldert|RP|235|50600|7650||
Wolferschwenda|TH|176|51233|10800||
Wolferstedt|ST|206|51426|11434||
Wolfmannshausen|TH|307|50429|10458||
Wolfsberg|ST|206|51553|11097||
Wolfsberg|TH|144|50706|10989||
Wolfsburg-Unkeroda|TH|360|50933|10267||
Wolfshagen|BB|270|53148|12011||
Wolfshain|BB|321|51580|14589||
Wolfsheim|RP|204|49872|8039||
Wollbrandshausen|NI|116|51583|10167||
Wollershausen|NI|116|51600|10250||
Wolletz|BB|343|53025|13901||
Wollin|BB|269|52283|12467||
Wollin|MV|354|53315|14217||
Wollmerath|RP|51|50150|6983||
Wolmersdorf|SH|161|54076|9102||
Wolsfeld|RP|75|49907|6466||
Woltersdorf|BB|343|53180|14217||
Woltersdorf|SH|163|53573|10643||
Woltersdorf|ST|147|52155|11778||
Woltershausen|NI|137|51983|9950||
Wolzig|BB|56|52267|13838||
Womrath|RP|282|49917|7450||
Wonneberg|BY|338|47917|12717||
Wonsheim|RP|7|49783|7967||
Woosmer|MV|193|53201|11182||
Wootz|BB|270|53066|11354||
Woppenroth|RP|282|49867|7417||
Wormsdorf|ST|44|52134|11193||
Worth|SH|163|53467|10417||
Wotenick|MV|209|53938|12988||
Wrangelsburg|MV|354|54016|13594||
Wredenhagen|MV|209|53290|12517||
Wriezener Höhe|BB|218|52700|14058||
Wrixum|SH|164|54700|8549||
Wrohm|SH|161|54213|9382||
Wulferstedt|ST|44|52020|11131||
Wulfsmoor|SH|171|53912|9724||
Wulkau|ST|326|52761|12074||
Wulkow|ST|147|52500|12133||
Wundersleben|TH|333|51154|11039||
Wust|BB|37|52415|12611||
Wust|ST|326|52552|12114||
Wustrow|MV|209|53228|12970||
Wustrow|MV|355|54347|12398||
Wutach|BW|358|47833|8433||
Wutha-Farnroda|TH|360|50953|10392||
Wutike|BB|270|53018|12375||
Wußwerk|BB|56|51927|14050||
Wyhratal|SN|184|51092|12520||
Wymeer|NI|183|53131|7243||
Wöbbelin|MV|193|53403|11502||
Wölferbütt|TH|360|50767|10050||
Wölferlingen|RP|369|50564|7851||
Wölfershausen|TH|307|50483|10433||
Wöllstadt|HE|370|50283|8767||
Wölmersen|RP|4|50717|7600||
Wölpinghausen Bergkirchen|NI|306|52413|9257||
Wölpinghausen Schmalenbruch-Windhorn|NI|306|52419|9273||
Wölpinghausen Wiedenbrügge|NI|306|52427|9260||
Wölpinghausen Wölpinghausen|NI|306|52419|9233||
Wörbzig|ST|11|51719|11894||
Wörmlitz|ST|147|52171|11845||
Wörnersberg|BW|97|48567|8567||
Wörnitz|BY|12|49258|10242||
Wörpen|ST|373|51926|12503||
Wülknitz|ST|11|51717|11933||
Wülperode|ST|125|51981|10599||
Wünsch|ST|300|51350|11797||
Wünsdorf|BB|336|52164|13472||
Würchwitz|ST|42|51019|12227||
Würrich|RP|282|49983|7300||
Würzweiler|RP|66|49650|7867||
Wüschheim|RP|282|50017|7417||
Wüstenfelde|MV|354|53944|13145||
Wüstenjerichow|ST|147|52219|12121||
Wüstheuterode|TH|73|51323|10059||
Zabakuck|ST|147|52456|12214||
Zabelsdorf|BB|246|53048|13253||
Zabenstedt|ST|206|51620|11671||
Zabitz|ST|11|51785|11924||
Zachow|BB|126|52484|12784||
Zadelsdorf|TH|112|50666|11941||
Zahrensdorf|MV|193|53759|11674||
Zapel|MV|193|53554|11666||
Zarnekow|MV|209|53902|12896||
Zarnewanz|MV|292|54058|12492||
Zechin|BB|218|52608|14452||
Zechin Buschdorf|BB|218|52602|14440||
Zechin Friedrichsaue|BB|218|52598|14473||
Zechin Zechin|BB|218|52612|14458||
Zeckerin|BB|76|51711|13632||
Zeddenick|ST|147|52139|11898||
Zedlitz|TH|112|50817|12033||
Zeesen|BB|56|52279|13638||
Zeestow|BB|126|52573|12959||
Zehbitz|ST|11|51675|12132||
Zehlendorf|BB|246|52784|13388||
Zehna|MV|292|53716|12138||
Zehnhausen bei Rennerod|RP|369|50647|8060||
Zehnhausen bei Wallmerod|RP|369|50476|7924||
Zell|BY|47|49144|12414||
Zell|BY|140|50133|11800||
Zell am Harmersbach|BW|255|48346|8067||
Zell-Zellertal|RP|66|49649|8140||
Zella|TH|360|50672|10108||
Zemitz|MV|354|53978|13755||
Zemnick|ST|373|51865|12844||
Zempin|MV|354|54064|13954||
Zendscheid|RP|75|50100|6600||
Zens|ST|305|51939|11723||
Zepelin|MV|292|53835|12046||
Zepernick|BB|22|52651|13541||
Zepkow|MV|209|53302|12491||
Zeppernick|ST|147|52126|12022||
Zernitz|ST|11|52016|12084||
Zernitz-Lohm|BB|261|52875|12342||
Zernsdorf|BB|56|52304|13697||
Zerpenschleuse|BB|22|52852|13528||
Zerrenthin|MV|354|53494|14090||
Zeschdorf|BB|218|52421|14388||
Zeschdorf Alt Zeschdorf|BB|218|52425|14446||
Zeschdorf Döbberin|BB|218|52441|14374||
Zeschdorf Petershagen|BB|218|52398|14342||
Zetel Neuenburg|NI|99|53389|7955||
Zetel Zetel|NI|99|53395|7950||
Zethlingen|ST|5|52704|11290||
Zettemin|MV|209|53647|12830||
Zettingen|RP|51|50233|7200||
Zettlitz|SN|217|51067|12833||
Zeuchfeld|ST|42|51236|11828||
Zichow|BB|343|53189|14038||
Zichtau|ST|5|52606|11299||
Zickeritz|ST|305|51635|11734||
Zickhusen|MV|239|53759|11414||
Ziegelheim|TH|3|50933|12550||
Ziegelroda|ST|300|51333|11466||
Ziegendorf|MV|193|53296|11814||
Ziegenhain|RP|4|50683|7533||
Ziegenrück|TH|299|50608|11650||
Ziegra-Knobelsdorf|SN|217|51092|13075||
Zieko|ST|373|51914|12413||
Ziemendorf|ST|5|52914|11489||
Ziepel|ST|147|52149|11871||
Zierow|MV|239|53926|11376||
Zierzow|MV|193|53283|11683||
Ziethen|BB|22|52967|13917||
Ziethen|MV|354|53888|13675||
Ziethen|SH|163|53694|10809||
Zilly|ST|125|51946|10826||
Zilshausen|RP|282|50117|7383||
Ziltendorf Aurith|BB|249|52250|14683||
Ziltendorf Ernst-Thälmann-Siedlung|BB|249|52233|14633||
Zimmern|TH|298|51000|11633||
Zimmern unter der Burg|BW|381|48220|8719||
Zimmernsupra|TH|110|50983|10867||
Zimmerschied|RP|284|50350|7783||
Zinndorf|BB|218|52502|13922||
Zinnowitz|MV|354|54067|13900||
Zinzow|MV|354|53713|13545||
Zirchow|MV|354|53891|14139||
Zirkow|MV|355|54389|13540||
Zirzow|MV|209|53583|13197||
Zislow|MV|209|53432|12313||
Zobbenitz|ST|44|52404|11368||
Zollchow|BB|126|52528|12210||
Zootzen|BB|246|53153|13211||
Zorbau|ST|42|51192|12023||
Zotzenheim|RP|204|49867|7967||
Zschaitz-Ottewig|SN|217|51175|13200||
Zuchau|ST|305|51854|11852||
Zudar|MV|355|54261|13350||
Zweifelscheid|RP|75|50033|6250||
Zweimen|ST|300|51362|12139||
Zwinge|TH|73|51552|10379||
Zwingenberg|BW|226|49419|9041||
Zölkow|MV|193|53563|11821||
Zöllnitz|TH|298|50873|11641||
Zörnigall|ST|373|51870|12755||
Zöschingen|BY|63|48674|10325||
Zühlsdorf|BB|246|52730|13388||
Zülow|MV|193|53577|11272||
Züsch|RP|340|49650|7000||
Züsedom|MV|354|53444|14018||
Züsow|MV|239|53922|11674||
Öllingen|BW|2|48529|10148||
Ölsen|RP|4|50733|7600||
Ölsig|BB|76|51683|13375||
Übereisenbach|RP|75|50000|6150||
Ückeritz|MV|354|54013|14049||
Ürzig|RP|28|49979|7006||
Üttfeld|RP|75|50133|6250||` };
