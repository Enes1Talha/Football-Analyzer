begin;
-- Keep the existing answer keys and published rounds intact.
create or replace function public.game_mix_words(w text) returns text
language plpgsql volatile set search_path='' as $fn$
declare
 labels constant jsonb := $labels${
  "ETO O": "ETOO",
  "DIEGOREYES": "DIEGO REYES",
  "BRUNOALVES": "BRUNO ALVES",
  "AGUERO": "AGÜERO",
  "VANDERSAR": "VAN DER SAR",
  "VANBASTEN": "VAN BASTEN",
  "RUICOSTA": "RUI COSTA",
  "BRUNOFERNANDES": "BRUNO FERNANDES",
  "GOTZE": "GÖTZE",
  "YAYATOURE": "YAYA TOURE",
  "DELPIERO": "DEL PIERO",
  "EMRE BELOZOGLU": "EMRE BELÖZOĞLU",
  "ARDA GULER": "ARDA GÜLER",
  "ORKUN KOKCU": "ORKUN KÖKÇÜ",
  "CAGLAR SOYUNCU": "ÇAĞLAR SÖYÜNCÜ",
  "UGURCAN CAKIR": "UĞURCAN ÇAKIR",
  "CANER ERKIN": "CANER ERKİN",
  "SELCUK INAN": "SELÇUK İNAN",
  "TUMER METIN": "TÜMER METİN",
  "SALIH UCAN": "SALİH UÇAN",
  "KEREM AKTURKOGLU": "KEREM AKTÜRKOĞLU",
  "UMIT DAVALA": "ÜMİT DAVALA",
  "HAMIT ALTINTOP": "HAMİT ALTINTOP",
  "OKTAY DERELIOGLU": "OKTAY DERELİOĞLU",
  "RUSTU RECBER": "RÜŞTÜ REÇBER",
  "SERGEN YALCIN": "SERGEN YALÇIN",
  "CENGIZ UNDER": "CENGİZ ÜNDER",
  "TANJU COLAK": "TANJU ÇOLAK",
  "BULENT KORKMAZ": "BÜLENT KORKMAZ",
  "TUNCAY SANLI": "TUNCAY ŞANLI",
  "FEYYAZ UCAR": "FEYYAZ UÇAR",
  "FATIH TEKKE": "FATİH TEKKE",
  "SEMIH SENTURK": "SEMİH ŞENTÜRK",
  "HAKAN CALHANOGLU": "HAKAN ÇALHANOĞLU",
  "MESUT OZIL": "MESUT ÖZİL",
  "ILKAY GUNDOGAN": "İLKAY GÜNDOĞAN",
  "ARIF ERDEM": "ARİF ERDEM",
  "ERGUN PENBE": "ERGÜN PENBE",
  "HASAN SAS": "HASAN ŞAŞ",
  "OMER TOPRAK": "ÖMER TOPRAK",
  "UMIT KARAN": "ÜMİT KARAN",
  "METIN OKTAY": "METİN OKTAY",
  "YUNUS AKGUN": "YUNUS AKGÜN",
  "SALIH OZCAN": "SALİH ÖZCAN",
  "HAMI MANDIRALI": "HAMİ MANDIRALI",
  "IRFAN CAN KAHVECI": "İRFAN CAN KAHVECİ",
  "BARIS ALPER YILMAZ": "BARIŞ ALPER YILMAZ",
  "ABDULKERIM BARDAKCI": "ABDÜLKERİM BARDAKCI",
  "SEMIH KILICSOY": "SEMİH KILIÇSOY",
  "CENK OZKACAR": "CENK ÖZKACAR",
  "RUDIGER": "RÜDIGER",
  "GYOKERES": "GYÖKERES",
  "ALMUSRATI": "AL MUSRATI",
  "MERTGUNOK": "MERT GÜNOK",
  "UMUTMERAS": "UMUT MERAŞ",
  "MACALLISTER": "MAC ALLISTER",
  "SAMETAKAYDIN": "SAMET AKAYDIN",
  "MELIHKABASAKAL": "MELİH KABASAKAL",
  "EMIRHANTOPCU": "EMİRHAN TOPÇU",
  "MUSTAFAHEKIMOGLU": "MUSTAFA HEKİMOĞLU",
  "ARALSIMSIR": "ARAL ŞİMŞİR",
  "ILHANFAKILI": "İLHAN FAKILI",
  "MUSTAFAKUZEYAKCAY": "MUSTAFA KUZEY AKÇAY",
  "GIULIANOSIMEONE": "GIULIANO SIMEONE",
  "MARCUSTHURAM": "MARCUS THURAM",
  "GONCALORAMOS": "GONÇALO RAMOS",
  "LISANDROMARTINEZ": "LISANDRO MARTINEZ",
  "ENZOFERNANDEZ": "ENZO FERNANDEZ",
  "VANDIJK": "VAN DIJK",
  "DELIGT": "DE LIGT",
  "EMREMOR": "EMRE MOR",
  "RAFAMIR": "RAFA MIR",
  "BURKI": "BÜRKI",
  "DEROSSI": "DE ROSSI",
  "THOMASMULLER": "THOMAS MÜLLER",
  "KIMMINJAE": "KIM MINJAE",
  "LUISDIAZ": "LUIS DIAZ",
  "LUISSUAREZ": "LUIS SUAREZ",
  "THIAGOSILVA": "THIAGO SILVA",
  "BERNARDOSILVA": "BERNARDO SILVA",
  "JOAOFELIX": "JOAO FELIX",
  "THEOHERNANDEZ": "THEO HERNANDEZ",
  "PAULPOGBA": "PAUL POGBA",
  "GRANITXHAKA": "GRANIT XHAKA",
  "ALPHONSODAVIES": "ALPHONSO DAVIES",
  "LINDELOF": "LINDELÖF",
  "JEROMEBOATENG": "JEROME BOATENG",
  "DIOGOCOSTA": "DIOGO COSTA",
  "KAANAYHAN": "KAAN AYHAN",
  "MERTMULDUR": "MERT MÜLDÜR",
  "ALTAYBAYINDIR": "ALTAY BAYINDIR",
  "FERDIKADIOGLU": "FERDİ KADIOĞLU",
  "SERDARAZIZ": "SERDAR AZİZ",
  "ATTILASZALAI": "ATTILA SZALAI",
  "ISMAILYUKSEK": "İSMAİL YÜKSEK",
  "ENNERVALENCIA": "ENNER VALENCIA",
  "DIEGOROSSI": "DIEGO ROSSI",
  "ALEXTELLES": "ALEX TELLES",
  "OLIVERTORRES": "OLIVER TORRES",
  "JESUSNAVAS": "JESUS NAVAS",
  "RAULJIMENEZ": "RAUL JIMENEZ",
  "SCHURRLE": "SCHÜRRLE",
  "YUSUFYAZICI": "YUSUF YAZICI",
  "MAXIGOMEZ": "MAXI GOMEZ",
  "UMUTBOZOK": "UMUT BOZOK",
  "NACIUNUVAR": "NACİ ÜNÜVAR",
  "ONURBULUT": "ONUR BULUT",
  "GABRIELSARA": "GABRIEL SARA",
  "DENIZGUL": "DENİZ GÜL",
  "UMUTNAYIR": "UMUT NAYİR",
  "DOGANALEMDAR": "DOĞAN ALEMDAR",
  "TAYLANBULUT": "TAYLAN BULUT",
  "UMITAKDAG": "ÜMİT AKDAĞ",
  "YASINOZCAN": "YASİN ÖZCAN",
  "KARTALYILMAZ": "KARTAL YILMAZ",
  "ALEXSANDRO": "ALEX SANDRO",
  "STRYGERLARSEN": "STRYGER LARSEN",
  "ABDULKADIROMUR": "ABDÜLKADİR ÖMÜR",
  "ERSINDESTANOGLU": "ERSİN DESTANOĞLU",
  "GABRIELPAULISTA": "GABRIEL PAULISTA",
  "MUSTAFAESKIHELLAC": "MUSTAFA ESKİHELLAÇ",
  "AHMETBIRCAN": "AHMET BİRCAN",
  "KAZIMCANKARATAS": "KAZIMCAN KARATAŞ",
  "MERTHAKANYANDAS": "MERT HAKAN YANDAŞ",
  "ANDREASCHRISTENSEN": "ANDREAS CHRISTENSEN",
  "ANTONIOVALENCIA": "ANTONIO VALENCIA",
  "LORENZOPELLEGRINI": "LORENZO PELLEGRINI",
  "EMERSONPALMIERI": "EMERSON PALMIERI",
  "LUCASHERNANDEZ": "LUCAS HERNANDEZ",
  "FRENKIEDEJONG": "FRENKIE DE JONG",
  "THORGANHAZARD": "THORGAN HAZARD",
  "KENNYTETE": "KENNY TETE",
  "ALANVARELA": "ALAN VARELA",
  "TIAGODJALO": "TIAGO DJALO",
  "LEODUBOIS": "LEO DUBOIS",
  "JOANJORDAN": "JOAN JORDAN",
  "JOSHUAKING": "JOSHUA KING",
  "GONCALOINACIO": "GONÇALO INACIO",
  "RICARDOESGAIO": "RICARDO ESGAIO",
  "HECTORHERRERA": "HECTOR HERRERA",
  "ANDERHERRERA": "ANDER HERRERA",
  "TOKOEKAMBI": "TOKO EKAMBI",
  "KOLOMUANI": "KOLO MUANI",
  "STRAHINJAPAVLOVIC": "STRAHINJA PAVLOVIC",
  "KASSOUMOUATTARA": "KASSOUM OUATTARA",
  "LUUKDEJONG": "LUUK DE JONG",
  "DALEYBLIND": "DALEY BLIND",
  "JOELMATIP": "JOEL MATIP",
  "ANDREONANA": "ANDRE ONANA",
  "VOLKAN DEMIREL": "VOLKAN DEMİREL"
}$labels$::jsonb;
 part text; mixed text; result text[] := '{}';
begin
 foreach part in array string_to_array(coalesce(labels->>w,replace(w,'-','')), ' ') loop
  select string_agg(ch,'' order by random()) into mixed from regexp_split_to_table(part,'') ch;
  if mixed=part then mixed:=substr(part,2)||left(part,1); end if;
  result:=array_append(result,mixed);
 end loop;
 return array_to_string(result,'/');
end $fn$;
revoke all on function public.game_mix_words(text) from public, anon, authenticated;

-- Replace only puzzle generation. Both RPCs persist the puzzle once before revealing it.
do $patch$
declare def text; updated text;
begin
 def:=pg_get_functiondef('public.game_room_before_match(text,text,text)'::regprocedure);
 if position('public.game_mix_words(selected.word)' in def)=0 then
  updated:=regexp_replace(def,'letters:=upper[(]public.game_answer_key[(]selected.word[)][)];[^;]*;[^;]*; end if;', 'mixed:=public.game_mix_words(selected.word);');
  if updated=def then raise exception 'Unexpected room definition'; end if;
  execute updated;
 end if;
 def:=pg_get_functiondef('public.game_solo_daily(text,text,text,text)'::regprocedure);
 if position('public.game_mix_words(q->>''word'')' in def)=0 then
  updated:=regexp_replace(def,'select string_agg[(]ch,[^;]+ into puzzle [^;]*;[^;]*; end if;', 'puzzle:=public.game_mix_words(q->>''word'');');
  if updated=def then raise exception 'Unexpected daily definition'; end if;
  execute updated;
 end if;
end $patch$;
commit;
