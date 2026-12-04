// Gegenereerd uit de opzoektabellen van de oude site (royaloak.sql, 2022).
// Bron: prod_2_type, prod_2_geslacht, prod_2_movement, prod_2_productie_status,
// prod_2_materiaal, prod_2_modelnaam, prod_2_type_uurwerk en type_uurwerk_2_movement.
// Niet met de hand aanpassen zonder de bron te controleren.

export const TYPES = [
  "Concept",
  "RoyalOak",
  "RoyalOak Lady",
  "RoyalOak OffShore",
  "Pocketwatch",
  "RoyalOak OffShore Lady",
  "Prototype",
  "Other"
] as const
export const GESLACHT = [
  "Gent",
  "Lady",
  "Mid-size",
  "Oversized"
] as const
export const MOVEMENTS = [
  "Handwound",
  "Self winding",
  "Quartz"
] as const
export const STATUSES = [
  "Boutique only-limited",
  "Boutique Only",
  "By request",
  "Discontinued",
  "Gift",
  "In production",
  "Limited",
  "Only for Customers",
  "Piece Unique",
  "Prototype",
  "Units per Year",
  "Charity"
] as const

// materiaal wordt als code opgeslagen (ST, SA, ...); label = kast / band
export const MATERIALS: { code: string; label: string }[] = [
  {
    "code": "AI",
    "label": "Alacrite / Titanium"
  },
  {
    "code": "AK",
    "label": "Yellow Gold / Rubber"
  },
  {
    "code": "AU",
    "label": "Steel / Bronze"
  },
  {
    "code": "BA",
    "label": "Yellow Gold / Yellow Gold"
  },
  {
    "code": "BC",
    "label": "White Gold / White Gold"
  },
  {
    "code": "BN",
    "label": "White Gold / PVD coated"
  },
  {
    "code": "CA",
    "label": "White Gold / Yellow Gold"
  },
  {
    "code": "CB",
    "label": "Ceramic / Blanco"
  },
  {
    "code": "CE",
    "label": "Ceramic / Ceramic"
  },
  {
    "code": "CK",
    "label": "White Gold / Rubber"
  },
  {
    "code": "CO",
    "label": "white gold / Ceramet"
  },
  {
    "code": "CR",
    "label": "White Gold / Rose Gold"
  },
  {
    "code": "FO",
    "label": "Forged Carbon / Ceramic"
  },
  {
    "code": "FS",
    "label": "Forged Carbon / Forged Carbon"
  },
  {
    "code": "FT",
    "label": "Forged Carbon / Titanium"
  },
  {
    "code": "IB",
    "label": "Titanium / Blue coated steel"
  },
  {
    "code": "IC",
    "label": "Titanium / White Gold"
  },
  {
    "code": "IK",
    "label": "Titanium / Rubber"
  },
  {
    "code": "IM",
    "label": "Titanium / Cermet"
  },
  {
    "code": "IN",
    "label": "Titanium / Black coated titanium"
  },
  {
    "code": "IO",
    "label": "Titanium / Ceramic"
  },
  {
    "code": "IP",
    "label": "Titanium / Platinum"
  },
  {
    "code": "IR",
    "label": "Titanium / Rose Gold"
  },
  {
    "code": "IS",
    "label": "Titanium / Steel"
  },
  {
    "code": "OF",
    "label": "Rose gold / Forged carbon"
  },
  {
    "code": "OI",
    "label": "Rose Gold / Titanium"
  },
  {
    "code": "OK",
    "label": "Rose Gold / Rubber"
  },
  {
    "code": "OL",
    "label": "Rose Gold / Tantalum"
  },
  {
    "code": "OM",
    "label": "Rose Gold / Cermet"
  },
  {
    "code": "OR",
    "label": "Rose Gold / Rose Gold"
  },
  {
    "code": "PL",
    "label": "Platinum / Tantalum"
  },
  {
    "code": "PM",
    "label": "Platinum / Cermet"
  },
  {
    "code": "PO",
    "label": "Platinum / Carbon"
  },
  {
    "code": "PR",
    "label": "Platinum / Rose gold"
  },
  {
    "code": "PT",
    "label": "Platinum / Platinum"
  },
  {
    "code": "RC",
    "label": "Rose gold / White gold"
  },
  {
    "code": "RO",
    "label": "Rose Gold / Carbon"
  },
  {
    "code": "RP",
    "label": "Rose Gold / Platinum"
  },
  {
    "code": "SA",
    "label": "Steel / Yellow Gold"
  },
  {
    "code": "SB",
    "label": "Steel / Blue coated steel"
  },
  {
    "code": "SC",
    "label": "Steel / White Gold"
  },
  {
    "code": "SK",
    "label": "Steel / Rubber"
  },
  {
    "code": "SN",
    "label": "Steel / Black Coated Steel"
  },
  {
    "code": "SO",
    "label": "Steel / Carbon or Ceramic"
  },
  {
    "code": "SP",
    "label": "Steel / Platinum"
  },
  {
    "code": "SR",
    "label": "Steel / Rose Gold"
  },
  {
    "code": "ST",
    "label": "Steel / Steel"
  },
  {
    "code": "TA",
    "label": "Tantalum / Yellow Gold"
  },
  {
    "code": "TI",
    "label": "Titanium / Titanium"
  },
  {
    "code": "TK",
    "label": "Tantalum / Rubber"
  },
  {
    "code": "TP",
    "label": "Tantalum / Platinum"
  },
  {
    "code": "TR",
    "label": "Tantalum / Rose Gold"
  },
  {
    "code": "TS",
    "label": "Tantalum / Steel"
  },
  {
    "code": "TT",
    "label": "Tantalum / Steel"
  }
]

export const MODEL_NAMES: string[] = [
  "125th Anniversary",
  "125th Anniversary Pocket Watch",
  "15400ST nr. 0001",
  "40th anniversary skeleton",
  "40th anniversary skeleton tourbillon",
  "57th street",
  "57th street Lady",
  "ADC",
  "Al Naboodah",
  "Alinghi",
  "Alinghi Polaris",
  "Alinghi Polaris Restivo",
  "Alinghi Polaris Team Watch",
  "Alinghi Sertie",
  "Annual Calendar",
  "AP italia 10 ani",
  "Arnold Schwarzenegger",
  "Arnold's All-Stars",
  "Arnold's All-Stars Governor seal",
  "Barrichello 257",
  "Barrichello II",
  "Barrichello II Roman nr.",
  "Barrichello III",
  "Battle ship skeleton",
  "Blue Jean",
  "Bucherer",
  "BumbleBee",
  "Carlson",
  "Championship",
  "Chrono Tourbillon",
  "Chrono Tourbillon Abruzzo",
  "Chrono Tourbillon Las Vegas",
  "Chrono Tourbillon Restivo",
  "Chronograph",
  "Chronograph gentelemen driver",
  "Chronopassion",
  "City of Sails Alinghi",
  "City of Sails be hAPpy",
  "Concept",
  "Concept Carbon Chronograph",
  "Concept Chronograph",
  "Concept GMT",
  "Concept Laptimer Michael Schumacher",
  "Concept RD#1",
  "Concept Thematic",
  "Cortina",
  "Date",
  "Day Date",
  "Diver",
  "Don Ramon de la Cruz",
  "Don Ramon de la Cruz Lady",
  "Dual Time",
  "Dubail",
  "Dubail Diamond Set",
  "Elteger 60th anniversary",
  "End of Days",
  "Equation of time",
  "Eurocopter",
  "FC Barcelona",
  "fob-watch 125th anniversary",
  "Foundation",
  "Full Calendar",
  "Full Calendar Hong Kong",
  "Full Calendar Nagano",
  "George H.W. Bush",
  "Ginza",
  "Grand Prix",
  "Grand Prix Roman nr.",
  "Grande Complication",
  "Grande complication 125th anniversary",
  "Grande Complication 40th Anniversary",
  "Grande Complication Openworked",
  "Grande Complication Pride of Argentina",
  "Grande Complication Pride of Mexico",
  "Grande Complication Skeleton",
  "Grande Complication Skeleton 40th Anniversary",
  "Gstaad Classic",
  "Harrods Tuxedo Lady",
  "hour minute",
  "hour minute lady",
  "Indianapolis grand prix chrono",
  "Italian national football team",
  "Jalan Bukit Bintang",
  "Jay-Z",
  "Juan Pablo Montoya JPM",
  "Juan Pablo Montoya Signed JPM",
  "Jumbo",
  "Jumbo Hour Glass",
  "Jumbo Italia",
  "Jumbo Jubilee",
  "Jumbo skeleton",
  "Kidz Horizon",
  "King of Thailand's 80th Anniversary",
  "La Boutique Lady&#39;s",
  "La Boutique New York",
  "La Boutique Paris",
  "La Boutique Platinum",
  "Lady Alinghi",
  "Lady Carbon",
  "Lady Chronograph",
  "Lady Hour Minutes",
  "LadyCat",
  "LadyCat crew VIP",
  "Las Vegas Strip",
  "Las Vegas Strip Diamond Set",
  "Las Vegas Strip Lady",
  "Lava Hour Glass",
  "Leaves Collection",
  "LeBron James",
  "Legacy",
  "Leo Messi",
  "Macau Dual Time",
  "Marcus",
  "Masato",
  "Masato Diamond Set",
  "Michael Schumacher",
  "Montauk Highway",
  "Montenapoleone",
  "Montreux Grand Prix 2006",
  "Moon Phase",
  "Nick Faldo",
  "Nigeria",
  "Novak Djokovic foundation",
  "NSync",
  "Oceanografia",
  "Offhore 20th anniversary 1993-2013",
  "Only Watch 2007",
  "Orchard Road",
  "Pav&eacute;",
  "Pendant watch",
  "Perpetual 120th Anniversary",
  "Perpetual Calendar",
  "Perpetual Calendar Restivo",
  "Perpetual Calendar USA boutique",
  "perpetual skeleton 125th anniversary",
  "Perpetual Squeleton",
  "Pictet &amp; Cie",
  "Pocketwatch",
  "Pocketwatch Battle ship",
  "pocketwatch hour minute",
  "pocketwatch hour minute skeleton",
  "pocketwatch perpetual calendar",
  "Pocketwatch perpetual calendar skeleton",
  "Porto cervo",
  "Pride of Argentina",
  "Pride of China",
  "Pride of Indonesia",
  "Pride of Mexico",
  "Pride of Russia",
  "Pride of Siam",
  "Qatar",
  "Queen Elizabeth II Cup 2003 &#40; QE II Cup &#41;",
  "Queen Elizabeth II Cup 2006 &#40; QE II Cup &#41;",
  "Queen Elizabeth II Cup 2007 &#40;QE II Cup&#41;",
  "Queen Elizabeth II Cup 2007 Winner&#39;s Watch &#40;QE II Cup&#41;",
  "Queen Elizabeth II Cup 2009 &#40; QE II Cup &#41;",
  "Queen Elizabeth II Cup 2011 &#40; QE II Cup &#41;",
  "Queen Elizabeth II Cup 2014",
  "Queen Elizabeth II Cup 2015",
  "Queen Elizabeth II cup Winner's watch 2006 (QE II Cup)",
  "Queens Road",
  "Rectangular",
  "Restivo",
  "Rhone Fusterie",
  "Rodeo Drive",
  "Rubens Barrichello",
  "Rue St-Honoré",
  "Sachin Tendulkar",
  "Sachin Tendulkar 10",
  "Scuba",
  "Scuba Bartorelli",
  "Scuba Boutique",
  "Scuba Wempe",
  "Sebastien Buemi",
  "Seddiqi",
  "Shaquille O'Neal",
  "Sincere",
  "Singapore GP",
  "Skeleton",
  "Spec Ego",
  "Stars",
  "Survivor",
  "Sydney to Hobart",
  "T3",
  "Taipei 101",
  "Tapada Nacional de Mafra",
  "Team Alinghi",
  "The National Classic Tour 2005",
  "The National Classic Tour 2007",
  "The National Classic Tour 2008",
  "The National Classic Tour 2009",
  "The National Classic Tour 2010",
  "The Purists 10th anniversary",
  "Themes",
  "Time to Give 2000",
  "Time to Give 2010",
  "Time to Give for Afghanistan 2003",
  "Time Zone",
  "Time Zone Hong Kong",
  "Tour Auto",
  "Tour Auto 2008",
  "Tour Auto 2009",
  "Tour Auto 2010",
  "Tour Auto 2012",
  "Tourbillon",
  "Tourbillon Skeleton",
  "Tradition d&#39;Excellence no. 4",
  "Tribute to Italy",
  "Trulli",
  "Tutti Frutti",
  "Tuxedo Gentleman",
  "Tuxedo Lady",
  "US Boutique",
  "White Chronograph",
  "Worth Avenue",
  "You and Me",
  "Yung Hsin Dual Time"
]
export const CALIBERS: string[] = [
  "2003",
  "2062",
  "2120",
  "2120/2800",
  "2120/2800SQ",
  "2120/2801",
  "2120/2802",
  "2120/2802SQ",
  "2120/2806",
  "2120/2808",
  "2120SQ",
  "2121",
  "2121SQ",
  "2123",
  "2124/2810",
  "2124/2825",
  "2125",
  "2126/2840",
  "2127/2827",
  "2129/2845",
  "2130",
  "2131",
  "2140",
  "2141/2806",
  "2224/2810",
  "2224/2814",
  "2224/2825",
  "2225",
  "2226/2839",
  "2226/2840",
  "2226/2840 JPM",
  "2229/2845",
  "2324/2810",
  "2325",
  "2326/2839",
  "2326/2840",
  "2326/2847",
  "2326/2848",
  "2329/2846",
  "2385",
  "2502",
  "2505",
  "2506",
  "2508",
  "2601",
  "2610",
  "2612",
  "2710",
  "2711",
  "2712",
  "2713",
  "2714",
  "2716",
  "2810",
  "2875",
  "2885",
  "2889",
  "2893",
  "2895",
  "2896",
  "2897",
  "2912",
  "2913",
  "2923",
  "2924",
  "2924 SQ",
  "2930",
  "2933",
  "2936",
  "2937",
  "2941",
  "3120",
  "3123/3909",
  "3126/3840",
  "3126/3840 44mm",
  "3126/3840 MS",
  "3129",
  "5020",
  "5020/2820",
  "5020SQ",
  "5025",
  "5122",
  "5122 40th ann",
  "5134"
]

// Caliber -> movement, alleen waar de oude site het eenduidig vastlegde
export const CALIBER_MOVEMENT: Record<string, string> = {
  "2003": "Handwound",
  "2062": "Self winding",
  "2120": "Self winding",
  "2121": "Self winding",
  "2123": "Self winding",
  "2130": "Self winding",
  "2131": "Self winding",
  "2140": "Self winding",
  "2225": "Self winding",
  "2325": "Self winding",
  "2385": "Self winding",
  "2508": "Quartz",
  "2601": "Quartz",
  "2610": "Quartz",
  "2612": "Quartz",
  "2710": "Quartz",
  "2711": "Quartz",
  "2712": "Quartz",
  "2713": "Quartz",
  "2714": "Quartz",
  "2716": "Quartz",
  "2875": "Self winding",
  "2885": "Self winding",
  "2889": "Handwound",
  "2893": "Handwound",
  "2895": "Handwound",
  "2896": "Handwound",
  "2897": "Self winding",
  "2912": "Handwound",
  "2913": "Handwound",
  "2923": "Handwound",
  "2924": "Handwound",
  "2930": "Handwound",
  "2933": "Handwound",
  "2936": "Handwound",
  "2937": "Handwound",
  "2941": "Handwound",
  "3120": "Self winding",
  "3129": "Self winding",
  "5020": "Handwound",
  "5025": "Handwound",
  "5122": "Self winding",
  "5134": "Self winding",
  "5122 40th ann": "Self winding",
  "2924 SQ": "Handwound",
  "2120/2801": "Self winding",
  "2120/2802": "Self winding",
  "2120/2808": "Self winding",
  "2229/2845": "Self winding",
  "2120/2802SQ": "Self winding",
  "3126/3840": "Self winding",
  "2226/2839": "Self winding",
  "2120/2800": "Self winding",
  "2224/2825": "Self winding",
  "2226/2840": "Self winding",
  "2120SQ": "Self winding",
  "2120/2800SQ": "Self winding",
  "2120/2806": "Self winding",
  "2127/2827": "Self winding",
  "2226/2840 JPM": "Self winding",
  "2324/2810": "Self winding",
  "2326/2840": "Self winding",
  "2326/2847": "Self winding",
  "2326/2848": "Self winding",
  "2329/2846": "Self winding",
  "2124/2810": "Self winding",
  "5020/2820": "Handwound",
  "2141/2806": "Self winding",
  "3123/3909": "Self winding",
  "3126/3840 MS": "Self winding",
  "2326/2839": "Self winding",
  "2126/2840": "Self winding",
  "5020SQ": "Handwound",
  "3126/3840 44mm": "Self winding"
}
