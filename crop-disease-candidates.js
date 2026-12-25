/* MUKUL preliminary crop disease & pest candidates.
 * Advisory-only lookup keyed by the selected crop and reported symptom.
 * No image inference, diagnosis, treatment selection, or pesticide dosage.
 */
(function () {
  "use strict";
  const form = document.getElementById("crop-help-form");
  const report = document.getElementById("crop-help-result");
  const cropSelect = document.getElementById("help-crop");
  const symptomSelect = document.getElementById("help-symptom");
  if (!form || !report || !cropSelect || !symptomSelect) return;

  const sources = {
    bangladesh: [
      { label: "BAMIS / Bangladesh Agro-Meteorological Information Service", url: "https://www.bamis.gov.bd/" },
      { label: "DAE / Department of Agricultural Extension", url: "https://dae.gov.bd/" },
      { label: "CABI Plantwise factsheets", url: "https://plantwiseplusknowledgebank.org/" }
    ],
    rice: [
      { label: "BRRI rice disease guidance", url: "https://riceprofile.brri.gov.bd/cultivation/disease" },
      { label: "IRRI Rice Knowledge Bank", url: "https://www.knowledgebank.irri.org/" }
    ],
    potato: [
      { label: "CABI Bangladesh factsheet: Late blight of potato", url: "https://factsheetadmin.plantwise.org/Uploads/PDFs/20157800231.pdf" },
      { label: "BAMIS agricultural bulletins", url: "https://www.bamis.gov.bd/" }
    ],
    vegetables: [
      { label: "BAMIS agricultural bulletins", url: "https://www.bamis.gov.bd/" },
      { label: "CABI Plantwise factsheets", url: "https://plantwiseplusknowledgebank.org/" }
    ],
    horticulture: [
      { label: "BAMIS agricultural bulletins", url: "https://www.bamis.gov.bd/" },
      { label: "CABI Plantwise factsheets", url: "https://plantwiseplusknowledgebank.org/" }
    ],
    field: [
      { label: "BAMIS agricultural bulletins", url: "https://www.bamis.gov.bd/" },
      { label: "CABI Plantwise factsheets", url: "https://plantwiseplusknowledgebank.org/" }
    ]
  };

  // Each entry is deliberately symptom-specific. "Clue" is a field check,
  // not a machine-derived finding. Empty combinations must not invent a name.
  const db = {
    rice: {
      spots: [["Rice blast", "ধানের ব্লাস্ট", "Spindle-shaped lesions, often with grey centres and brown margins."], ["Brown spot", "বাদামি দাগ রোগ", "Discrete brown lesions; confirm lesion pattern and crop stage."]],
      yellow: [["Bacterial leaf blight", "ব্যাকটেরিয়াজনিত পাতাপোড়া", "Yellowing or drying may begin at leaf tips/margins; check water-soaked streaks."], ["Rice tungro disease", "ধানের টুংরো রোগ", "Yellow-orange discoloration with stunting; check for leafhoppers and uneven patches."]],
      wilt: [["Sheath blight", "খোলপোড়া", "Lesions on leaf sheaths near the waterline may spread upward; not a general whole-plant wilt."], ["Bacterial leaf blight", "ব্যাকটেরিয়াজনিত পাতাপোড়া", "Leaf-tip drying and yellowing can resemble drought or nutrient stress."]],
      pests: [["Rice stem borer", "ধানের মাজরা পোকা", "Deadhearts or whiteheads; split affected tillers to inspect for larvae."], ["Brown planthopper", "বাদামি গাছফড়িং", "Hopper burn in patches near the plant base; inspect lower stems."]],
      growth: [["Rice tungro disease", "ধানের টুংরো রোগ", "Stunting with yellow-orange leaves; verify vector presence."], ["Rice root-knot nematode", "ধানের শিকড়ের গিঁট নেমাটোড", "Root galls and patchy stunting require root examination."]]
    },
    maize: {
      spots: [["Turcicum leaf blight", "টারসিকাম পাতাপোড়া", "Long cigar-shaped grey-brown lesions."], ["Maydis leaf blight", "মেইডিস পাতাপোড়া", "Smaller rectangular or elongated lesions; laboratory/extension confirmation may be needed."]],
      yellow: [["Maize streak virus", "ভুট্টার স্ট্রিক ভাইরাস", "Fine chlorotic streaks along veins; check for leafhoppers."], ["Nitrogen deficiency", "নাইট্রোজেনের ঘাটতি", "Older leaves may yellow in a V-shape; this is a nutrient disorder, not an infectious disease."]],
      wilt: [["Fusarium stalk rot", "ফিউজেরিয়াম কাণ্ড পচা", "Lower stalk discoloration/softening and lodging; split stalk for inspection."], ["Bacterial stalk rot", "ব্যাকটেরিয়াজনিত কাণ্ড পচা", "Soft, water-soaked lower stalk with possible odour; confirm locally."]],
      pests: [["Fall armyworm", "ফল আর্মিওয়ার্ম", "Window-pane feeding, ragged whorl leaves and frass in the funnel."], ["Maize stem borer", "ভুট্টার কাণ্ড ছিদ্রকারী পোকা", "Shot holes and stem tunnelling; inspect whorls and stems."]],
      growth: [["Maize streak virus", "ভুট্টার স্ট্রিক ভাইরাস", "Stunting with vein-associated streaks."], ["Root/stalk rot complex", "শিকড়/কাণ্ড পচা রোগসমষ্টি", "Poor stand or lodging; inspect roots and basal stalks."]]
    },
    wheat: {
      spots: [["Spot blotch", "স্পট ব্লচ", "Brown lesions on leaves, often expanding under warm humid conditions."], ["Leaf rust", "পাতার মরিচা", "Orange-brown powdery pustules on leaves; verify with a close-up."]],
      yellow: [["Leaf rust", "পাতার মরিচা", "Orange-brown powdery pustules rather than uniform nutrient-like yellowing."], ["Yellow rust", "হলুদ মরিচা", "Yellow pustules in stripes; verify with a close-up."]],
      wilt: [["Fusarium crown/root rot", "ফিউজেরিয়াম ক্রাউন/শিকড় পচা", "Patchy yellowing and plant death; inspect crown and roots."], ["Take-all", "টেক-অল শিকড় রোগ", "Blackened roots/crown and whiteheads; requires root inspection."]],
      pests: [["Aphids", "জাব পোকা", "Colonies on leaves or ears; inspect for honeydew and curled leaves."], ["Wheat sawfly", "গমের করাতি পোকা", "Cut stems and lodging; inspect inside affected stems."]],
      growth: [["Wheat blast", "গমের ব্লাস্ট", "Partially or fully bleached heads with darkened necks need urgent expert checking."], ["Spot blotch", "স্পট ব্লচ", "Lower-leaf lesions and premature drying may reduce grain filling."]]
    },
    mango: {
      spots: [["Anthracnose", "অ্যানথ্রাকনোজ", "Dark, sunken leaf/twig/fruit lesions; humid weather favours infection."], ["Bacterial black spot", "ব্যাকটেরিয়াল ব্ল্যাক স্পট", "Angular, dark lesions with possible cracking or ooze; distinguish from fungal spots."]],
      yellow: [["Powdery mildew", "পাউডারি মিলডিউ", "White powdery growth on panicles/young tissues, sometimes with flower/fruit drop."], ["Mango malformation", "আমের ম্যালফরমেশন", "Abnormal compact panicles or shoots; leaf yellowing alone is insufficient."]],
      wilt: [["Mango dieback", "আমের ডাইব্যাক", "Twig-tip drying progressing inward; inspect pruning wounds and branches."], ["Root rot", "শিকড় পচা", "Decline with root/collar damage, often linked to poor drainage."]],
      pests: [["Mango hopper", "আমের হপার", "Small hoppers on panicles with honeydew/sooty mould."], ["Mealybug infestation", "মিলিবাগের আক্রমণ", "White waxy insects on shoots, panicles or fruit stalks."]],
      growth: [["Mango malformation", "আমের ম্যালফরমেশন", "Bunched vegetative shoots or malformed flower panicles."], ["Anthracnose", "অ্যানথ্রাকনোজ", "Flower/fruit infection can cause blossom blight and fruit loss."]]
    },
    banana: {
      spots: [["Sigatoka leaf spot complex", "সিগাটোকা পাতার দাগ", "Elongated streaks that develop into brown/black lesions."], ["Cordana leaf spot", "কর্ডানা পাতার দাগ", "Larger oval lesions with pale centres may occur; confirm leaf pattern."]],
      yellow: [["Fusarium wilt (Panama disease)", "ফিউজেরিয়াম ঢলে পড়া (পানামা রোগ)", "Older leaves yellow and collapse; inspect internal pseudostem vascular discoloration."], ["Banana bunchy top virus", "বান্চি টপ ভাইরাস", "Narrow upright leaves and dark green streaks on petioles; check aphids."]],
      wilt: [["Fusarium wilt (Panama disease)", "ফিউজেরিয়াম ঢলে পড়া (পানামা রোগ)", "Progressive yellowing and leaf collapse; vascular discoloration is important."], ["Bacterial wilt", "ব্যাকটেরিয়াজনিত ঢলে পড়া", "Sudden wilt and fruit internal discoloration/ooze; urgent expert confirmation."]],
      pests: [["Banana weevil borer", "কলার উইভিল পোকা", "Tunnels in corm/pseudostem and weak plants."], ["Banana aphid", "কলার জাব পোকা", "Colonies on leaf bases; vector of bunchy top virus."]],
      growth: [["Banana bunchy top virus", "বান্চি টপ ভাইরাস", "Severely stunted plants with crowded upright leaves."], ["Fusarium wilt", "ফিউজেরিয়াম ঢলে পড়া", "Progressive decline with vascular browning."]]
    },
    papaya: {
      spots: [["Anthracnose", "অ্যানথ্রাকনোজ", "Sunken dark fruit lesions; leaf spots may be less specific."], ["Papaya ringspot virus", "পেঁপের রিংস্পট ভাইরাস", "Mosaic/mottling and ring marks on fruit; check leaf distortion and stunting."]],
      yellow: [["Papaya ringspot virus", "পেঁপের রিংস্পট ভাইরাস", "Mosaic yellowing with leaf distortion and possible ring marks on fruit."], ["Papaya leaf curl disease", "পেঁপের লিফ কার্ল রোগ", "Upward curling, thickened veins and stunting; check whiteflies."]],
      wilt: [["Phytophthora root/collar rot", "ফাইটোফথোরা শিকড়/গোড়া পচা", "Collar softening, root decay and wilt, often in wet soil."], ["Bacterial soft rot", "ব্যাকটেরিয়াজনিত নরম পচা", "Water-soaked, soft stem/crown tissue; confirm by extension service."]],
      pests: [["Papaya mealybug", "পেঁপের মিলিবাগ", "White waxy colonies on leaves, stems or fruit, often with honeydew."], ["Whitefly infestation", "সাদা মাছির আক্রমণ", "Small white insects under leaves; may also transmit leaf-curl viruses."]],
      growth: [["Papaya ringspot virus", "পেঁপের রিংস্পট ভাইরাস", "Stunting, mosaic leaves and ring-marked fruit."], ["Papaya leaf curl disease", "পেঁপের লিফ কার্ল রোগ", "Small curled leaves and shortened internodes."]]
    },
    guava: {
      spots: [["Anthracnose", "অ্যানথ্রাকনোজ", "Dark sunken spots on fruit or leaves; fruit lesions may crack."], ["Cercospora leaf spot", "সারকোস্পোরা পাতার দাগ", "Small brown lesions with defined margins."]],
      yellow: [["Guava wilt disease", "পেয়ারার ঢলে পড়া রোগ", "Yellowing and progressive decline with root/collar damage."], ["Iron deficiency", "আয়রনের ঘাটতি", "Young leaves yellow between green veins; nutrient disorder, not infection."]],
      wilt: [["Guava wilt complex", "পেয়ারার উইল্ট রোগসমষ্টি", "Progressive wilt and root discoloration; laboratory/field diagnosis needed."], ["Phytophthora root rot", "ফাইটোফথোরা শিকড় পচা", "Root/collar decay associated with wet soil."]],
      pests: [["Fruit fly", "ফল ছিদ্রকারী মাছি", "Oviposition punctures, soft patches and larvae inside fruit."], ["Mealybug infestation", "মিলিবাগের আক্রমণ", "White waxy clusters on shoots or fruit."]],
      growth: [["Guava wilt complex", "পেয়ারার উইল্ট রোগসমষ্টি", "Patchy tree decline and reduced canopy."], ["Root-knot nematode", "রুট-নট নেমাটোড", "Root galls with weak growth; inspect roots."]]
    },
    litchi: {
      spots: [["Litchi downy blight", "লিচুর ডাউনি ব্লাইট", "Brown blight/decay on panicles or fruit under humid conditions."], ["Anthracnose", "অ্যানথ্রাকনোজ", "Dark lesions on leaves/twigs or fruit."]],
      yellow: [["Litchi erinose mite damage", "লিচুর ইরিনোজ মাইটের ক্ষতি", "Abnormal felt-like growth and distorted young leaves."], ["Nutrient deficiency", "পুষ্টির ঘাটতি", "General chlorosis without characteristic lesions; test soil/leaf."]],
      wilt: [["Twig dieback", "ডাল শুকিয়ে যাওয়া", "Progressive drying from shoot tips; inspect branch lesions."], ["Root rot", "শিকড় পচা", "Decline with damaged roots, especially in poorly drained soil."]],
      pests: [["Litchi erinose mite", "লিচুর ইরিনোজ মাইট", "Velvety/felt-like patches and curled young leaves."], ["Litchi fruit borer", "লিচুর ফল ছিদ্রকারী পোকা", "Entry holes/frass and damaged fruit; inspect fruit clusters."]],
      growth: [["Litchi erinose mite damage", "লিচুর ইরিনোজ মাইটের ক্ষতি", "Distorted new flush and reduced leaf expansion."], ["Litchi downy blight", "লিচুর ডাউনি ব্লাইট", "Panicle/fruit damage may reduce fruit set."]]
    },
    jackfruit: {
      spots: [["Fruit rot / Rhizopus rot", "ফল পচা", "Soft, spreading decay on fruit; identify from fruit and stem attachment."], ["Leaf spot complex", "পাতার দাগ রোগসমষ্টি", "Leaf spots have several causes; close-up and local confirmation needed."]],
      yellow: [["Root rot", "শিকড় পচা", "Canopy yellowing with poor drainage and root damage."], ["Nutrient deficiency", "পুষ্টির ঘাটতি", "Uniform/interveinal chlorosis; soil/leaf test needed."]],
      wilt: [["Dieback", "ডাইব্যাক", "Shoot/branch tips dry progressively; inspect cankers."], ["Root/collar rot", "শিকড়/গোড়া পচা", "Wilt with collar decay or waterlogged soil."]],
      pests: [["Jackfruit borer", "কাঁঠালের ছিদ্রকারী পোকা", "Frass, holes or internal fruit damage."], ["Mealybug infestation", "মিলিবাগের আক্রমণ", "Waxy insect colonies on tender shoots or fruit."]],
      growth: [["Root/collar rot", "শিকড়/গোড়া পচা", "Weak canopy and poor growth with root damage."], ["Dieback", "ডাইব্যাক", "Branch loss and reduced canopy."]]
    },
    citrus: {
      spots: [["Citrus canker", "সাইট্রাস ক্যান্কার", "Raised corky lesions with yellow halos on leaves/fruit."], ["Citrus scab", "সাইট্রাস স্ক্যাব", "Warty, raised lesions and distorted young tissues."]],
      yellow: [["Citrus greening (HLB)", "সাইট্রাস গ্রিনিং (HLB)", "Asymmetric blotchy mottle and lopsided fruit; confirm with expert/lab."], ["Iron deficiency", "আয়রনের ঘাটতি", "Interveinal yellowing on young leaves; not specific to infection."]],
      wilt: [["Phytophthora gummosis", "ফাইটোফথোরা গামোসিস", "Gum exudation and bark lesions near trunk base."], ["Citrus decline/root rot", "সাইট্রাস গাছের অবনতি/শিকড় পচা", "Decline with root/collar damage; inspect drainage and roots."]],
      pests: [["Citrus leaf miner", "সাইট্রাস লিফ মাইনার", "Silvery serpentine mines on young leaves."], ["Asian citrus psyllid", "সাইট্রাস সাইলিড", "Small insects on new flush; vector of citrus greening."]],
      growth: [["Citrus greening (HLB)", "সাইট্রাস গ্রিনিং (HLB)", "Blotchy mottling, small lopsided fruit and twig dieback."], ["Phytophthora root rot", "ফাইটোফথোরা শিকড় পচা", "Weak canopy with root/collar symptoms."]]
    },
    malta: null,
    fruit: null,
    tomato: {
      spots: [["Early blight", "আর্লি ব্লাইট", "Brown target-like rings, commonly on older leaves."], ["Late blight", "লেট ব্লাইট", "Water-soaked irregular lesions that turn brown; white growth may appear beneath leaves in humid weather."]],
      yellow: [["Tomato yellow leaf curl virus", "টমেটোর ইয়েলো লিফ কার্ল ভাইরাস", "Upward curling, yellowing and stunting; check whiteflies."], ["Early blight", "আর্লি ব্লাইট", "Yellowing around lower-leaf target spots."]],
      wilt: [["Bacterial wilt", "ব্যাকটেরিয়াজনিত ঢলে পড়া", "Rapid wilt while leaves may remain green; vascular browning/ooze test requires expert."], ["Fusarium wilt", "ফিউজেরিয়াম ঢলে পড়া", "Often progressive yellowing and one-sided vascular browning."]],
      pests: [["Tomato fruit borer", "টমেটোর ফল ছিদ্রকারী পোকা", "Entry holes and frass in fruit."], ["Whitefly infestation", "সাদা মাছির আক্রমণ", "Small white insects under leaves; can transmit leaf-curl virus."]],
      growth: [["Tomato yellow leaf curl virus", "টমেটোর ইয়েলো লিফ কার্ল ভাইরাস", "Stunting, curled yellow leaves and reduced fruit set."], ["Bacterial wilt", "ব্যাকটেরিয়াজনিত ঢলে পড়া", "Sudden plant collapse; inspect stem vascular tissue."]]
    },
    brinjal: {
      spots: [["Phomopsis blight", "ফোমপসিস ব্লাইট", "Circular leaf spots and fruit rot; inspect stems and fruits too."], ["Cercospora leaf spot", "সারকোস্পোরা পাতার দাগ", "Small grey-brown leaf lesions."]],
      yellow: [["Little leaf of brinjal", "বেগুনের লিটল লিফ", "Very small leaves, shortened internodes and bushy growth."], ["Bacterial wilt", "ব্যাকটেরিয়াজনিত ঢলে পড়া", "Yellowing may precede rapid wilt; inspect vascular tissue."]],
      wilt: [["Bacterial wilt", "ব্যাকটেরিয়াজনিত ঢলে পড়া", "Rapid wilt, often without initial yellowing; confirm locally."], ["Fusarium wilt", "ফিউজেরিয়াম ঢলে পড়া", "Progressive wilt and vascular discoloration."]],
      pests: [["Brinjal shoot and fruit borer", "বেগুনের ডগা ও ফল ছিদ্রকারী পোকা", "Wilted shoot tips, bore holes and frass in fruit."], ["Epilachna beetle", "এপিলাকনা বিটল", "Scraped leaf tissue leaving a net-like skeleton."]],
      growth: [["Little leaf of brinjal", "বেগুনের লিটল লিফ", "Severely reduced leaves and stunting."], ["Root-knot nematode", "রুট-নট নেমাটোড", "Root galls and weak growth."]]
    },
    chilli: {
      spots: [["Anthracnose / fruit rot", "অ্যানথ্রাকনোজ/ফল পচা", "Sunken circular fruit lesions, sometimes with concentric rings."], ["Cercospora leaf spot", "সারকোস্পোরা পাতার দাগ", "Small spots with pale centres and dark margins."]],
      yellow: [["Chilli leaf curl disease", "মরিচের লিফ কার্ল রোগ", "Curled, puckered leaves and shortened internodes; check whiteflies/mites."], ["Mosaic virus disease", "মোজাইক ভাইরাস রোগ", "Mottled light/dark green leaves and stunting."]],
      wilt: [["Phytophthora blight", "ফাইটোফথোরা ব্লাইট", "Sudden wilt with dark stem/collar lesions, often after wet weather."], ["Fusarium wilt", "ফিউজেরিয়াম ঢলে পড়া", "Progressive wilt and vascular discoloration."]],
      pests: [["Chilli thrips", "মরিচের থ্রিপস", "Silvery/scarred young leaves and distorted shoots."], ["Broad mite / spider mite damage", "ব্রড মাইট/স্পাইডার মাইটের ক্ষতি", "Bronzed, curled and rough young leaves; inspect leaf undersides."]],
      growth: [["Chilli leaf curl disease", "মরিচের লিফ কার্ল রোগ", "Stunting and small curled leaves."], ["Root-knot nematode", "রুট-নট নেমাটোড", "Root galls and patchy poor growth."]]
    },
    potato: {
      spots: [["Late blight", "লেট ব্লাইট/আলুর মড়ক", "Irregular water-soaked grey-brown lesions; white growth beneath leaves in humid weather."], ["Early blight", "আর্লি ব্লাইট", "Older leaves show dark target-like rings."]],
      yellow: [["Early blight", "আর্লি ব্লাইট", "Older leaves yellow around target-like lesions."], ["Potato leaf roll virus", "আলুর লিফ রোল ভাইরাস", "Upward rolling and leathery leaves, often with stunting."]],
      wilt: [["Bacterial wilt", "ব্যাকটেরিয়াজনিত ঢলে পড়া", "Rapid wilt and vascular browning; expert/lab confirmation needed."], ["Fusarium wilt", "ফিউজেরিয়াম ঢলে পড়া", "Progressive yellowing and vascular discoloration."]],
      pests: [["Potato tuber moth", "আলুর টিউবার মথ", "Leaf mines or tunnels in exposed tubers."], ["Aphids", "জাব পোকা", "Colonies on young growth; some species transmit viruses."]],
      growth: [["Potato leaf roll virus", "আলুর লিফ রোল ভাইরাস", "Rolled upright leaves and stunting."], ["Root-knot nematode", "রুট-নট নেমাটোড", "Root/tuber galls and uneven plant growth."]],
      storage: [["Fusarium dry rot", "ফিউজেরিয়াম ড্রাই রট", "Dry, sunken tuber lesions with internal dry decay."], ["Bacterial soft rot", "ব্যাকটেরিয়াজনিত নরম পচা", "Wet, soft, often foul-smelling tuber decay."]]
    },
    onion: {
      spots: [["Purple blotch", "পার্পল ব্লচ", "Elongated purple-brown lesions with yellow margins."], ["Downy mildew", "ডাউনি মিলডিউ", "Pale elongated patches with grey-violet growth in humid conditions."]],
      yellow: [["Downy mildew", "ডাউনি মিলডিউ", "Yellowing with pale elongated lesions and downy growth."], ["Onion thrips damage", "পেঁয়াজের থ্রিপসের ক্ষতি", "Silvery streaking and leaf tip drying; inspect leaf folds."]],
      wilt: [["Fusarium basal rot", "ফিউজেরিয়াম বেসাল রট", "Yellowing and dieback with basal plate/root decay."], ["White rot", "হোয়াইট রট", "White fungal growth and small black sclerotia at bulb base."]],
      pests: [["Onion thrips", "পেঁয়াজের থ্রিপস", "Tiny insects in leaf folds and silvery scars."], ["Onion maggot", "পেঁয়াজের ম্যাগট", "Larvae and soft rot around roots/bulb base."]],
      growth: [["Fusarium basal rot", "ফিউজেরিয়াম বেসাল রট", "Poor stand and basal plate decay."], ["Onion thrips damage", "পেঁয়াজের থ্রিপসের ক্ষতি", "Leaf scarring and reduced bulb development."]],
      storage: [["Neck rot", "নেক রট", "Softening and grey mould beginning at neck."], ["Black mould", "কালো ছত্রাকজনিত পচা", "Black powdery fungal growth between bulb scales."]]
    },
    garlic: {
      spots: [["Purple blotch", "পার্পল ব্লচ", "Elongated purple lesions with yellow margins."], ["Rust", "মরিচা রোগ", "Orange pustules on leaves; verify with close-up."]],
      yellow: [["Rust", "মরিচা রোগ", "Orange powdery pustules with yellowing."], ["Basal rot", "বেসাল রট", "Yellowing and drying with root/basal plate decay."]],
      wilt: [["Fusarium basal rot", "ফিউজেরিয়াম বেসাল রট", "Basal plate decay and weak roots."], ["White rot", "হোয়াইট রট", "White fungal growth and black sclerotia around bulb base."]],
      pests: [["Thrips", "থ্রিপস", "Silvery leaf scars and insects between leaves."], ["Bulb mite", "বাল্ব মাইট", "Damaged cloves and decay at bulb base."]],
      growth: [["Basal rot", "বেসাল রট", "Poor growth with root and basal plate damage."], ["Rust", "মরিচা রোগ", "Premature leaf damage from orange pustules."]],
      storage: [["Black mould", "কালো ছত্রাকজনিত পচা", "Black powdery growth on cloves or bulb."], ["Penicillium blue mould", "পেনিসিলিয়াম ব্লু মোল্ড", "Blue-green mould and shrivelling of cloves."]]
    },
    cabbage: {
      spots: [["Black rot", "ব্ল্যাক রট", "V-shaped yellow lesions from leaf margins with darkened veins."], ["Alternaria leaf spot", "অল্টারনারিয়া পাতার দাগ", "Dark circular spots, often with concentric rings."]],
      yellow: [["Downy mildew", "ডাউনি মিলডিউ", "Yellow patches above with grey-white growth beneath leaves."], ["Black rot", "ব্ল্যাক রট", "Yellow V-shaped leaf-margin lesions and black veins."]],
      wilt: [["Fusarium yellows", "ফিউজেরিয়াম ইয়েলো", "Yellowing and one-sided stunting; vascular browning may occur."], ["Clubroot", "ক্লাবরুট", "Wilting in warm periods with swollen, club-shaped roots."]],
      pests: [["Diamondback moth", "ডায়মন্ডব্যাক মথ", "Windowing and small holes; larvae may wriggle when disturbed."], ["Cabbage aphid", "বাঁধাকপির জাব পোকা", "Dense aphid colonies on inner leaves."]],
      growth: [["Clubroot", "ক্লাবরুট", "Stunting and swollen roots."], ["Black rot", "ব্ল্যাক রট", "Yellow V-shaped lesions and poor head development."]]
    },
    cauliflower: null,
    cucumber: {
      spots: [["Cucumber downy mildew", "শসার ডাউনি মিলডিউ", "Angular yellow lesions bounded by veins; grey-purple growth beneath leaves."], ["Alternaria leaf blight", "অল্টারনারিয়া পাতাপোড়া", "Irregular brown spots, sometimes with yellow margins."]],
      yellow: [["Cucumber downy mildew", "শসার ডাউনি মিলডিউ", "Angular yellow patches between veins."], ["Cucumber mosaic virus", "শসার মোজাইক ভাইরাস", "Mosaic mottling and distorted young leaves."]],
      wilt: [["Fusarium wilt", "ফিউজেরিয়াম ঢলে পড়া", "Progressive wilt and vascular browning."], ["Bacterial wilt", "ব্যাকটেরিয়াজনিত ঢলে পড়া", "Sudden wilt; bacterial streaming test requires expert confirmation."]],
      pests: [["Fruit fly", "ফল ছিদ্রকারী মাছি", "Punctures, soft fruit and maggots inside."], ["Red pumpkin beetle", "লাল কুমড়া বিটল", "Adults chew holes in leaves/seedlings."]],
      growth: [["Cucumber mosaic virus", "শসার মোজাইক ভাইরাস", "Mottled leaves, distortion and stunting."], ["Root-knot nematode", "রুট-নট নেমাটোড", "Root galls and patchy weak growth."]]
    },
    pumpkin: null,
    bottle_gourd: null,
    bitter_gourd: null,
    okra: {
      spots: [["Cercospora leaf spot", "সারকোস্পোরা পাতার দাগ", "Brown/grey spots with defined margins."], ["Powdery mildew", "পাউডারি মিলডিউ", "White powdery growth on leaf surfaces."]],
      yellow: [["Okra yellow vein mosaic disease", "ঢেঁড়সের হলুদ শিরা মোজাইক রোগ", "Yellow network along veins; check whitefly presence."], ["Enation leaf curl disease", "এনেশন লিফ কার্ল রোগ", "Leaf curling and vein thickening; confirm locally."]],
      wilt: [["Fusarium wilt", "ফিউজেরিয়াম ঢলে পড়া", "Progressive yellowing and vascular browning."], ["Root-knot nematode", "রুট-নট নেমাটোড", "Wilting with root galls."]],
      pests: [["Okra shoot and fruit borer", "ঢেঁড়সের ডগা ও ফল ছিদ্রকারী পোকা", "Bored shoots/fruits and frass."], ["Whitefly", "সাদা মাছি", "Small white insects beneath leaves; may transmit yellow vein mosaic." ]],
      growth: [["Yellow vein mosaic disease", "হলুদ শিরা মোজাইক রোগ", "Stunting and yellow network on leaves."], ["Root-knot nematode", "রুট-নট নেমাটোড", "Root galls and weak growth."]]
    },
    ginger: {
      spots: [["Leaf spot", "পাতার দাগ রোগ", "Brown lesions with yellow margins; confirm on leaf and crop stage."], ["Bacterial wilt", "ব্যাকটেরিয়াজনিত ঢলে পড়া", "Wilt with bacterial ooze from pseudostem/rhizome."]],
      yellow: [["Rhizome rot", "রাইজোম পচা", "Yellowing and pseudostem collapse with soft rhizome."], ["Leaf spot", "পাতার দাগ রোগ", "Yellowing around leaf lesions."]],
      wilt: [["Bacterial wilt", "ব্যাকটেরিয়াজনিত ঢলে পড়া", "Rapid wilt and bacterial ooze; isolate suspect plants and seek diagnosis."], ["Pythium rhizome rot", "পাইথিয়াম রাইজোম পচা", "Soft rotting rhizomes and yellowing in wet soil."]],
      pests: [["Shoot borer", "শুট বোরার", "Central shoot drying and bore holes."], ["Scale insects", "স্কেল পোকা", "Small scale-like insects on pseudostem/rhizome."]],
      growth: [["Rhizome rot complex", "রাইজোম পচা রোগসমষ্টি", "Poor emergence and soft rhizomes."], ["Root-knot nematode", "রুট-নট নেমাটোড", "Root galls and stunted growth."]],
      storage: [["Storage rot", "সংরক্ষণকালীন পচা", "Soft or mouldy rhizomes; check curing, injury and storage moisture."]]
    },
    turmeric: {
      spots: [["Leaf blotch", "পাতার ব্লচ", "Brown lesions that enlarge and coalesce."], ["Leaf spot", "পাতার দাগ রোগ", "Small brown spots with yellow margins."]],
      yellow: [["Rhizome rot", "রাইজোম পচা", "Yellowing and pseudostem collapse with rotting rhizomes."], ["Leaf blotch", "পাতার ব্লচ", "Yellowing around expanding leaf lesions."]],
      wilt: [["Pythium rhizome rot", "পাইথিয়াম রাইজোম পচা", "Soft rhizome decay and plant collapse in wet conditions."], ["Bacterial wilt", "ব্যাকটেরিয়াজনিত ঢলে পড়া", "Rapid wilt and possible bacterial ooze; expert confirmation needed."]],
      pests: [["Shoot borer", "শুট বোরার", "Bore holes and drying of central shoots."], ["Leaf roller", "পাতা মোড়ানো পোকা", "Leaves folded/rolled with feeding damage."]],
      growth: [["Rhizome rot complex", "রাইজোম পচা রোগসমষ্টি", "Poor stand and rotting planting rhizomes."], ["Root-knot nematode", "রুট-নট নেমাটোড", "Root galls and uneven growth."]],
      storage: [["Storage rot", "সংরক্ষণকালীন পচা", "Decay associated with wounds, moisture and poor storage."]]
    },
    betel: {
      spots: [["Anthracnose", "অ্যানথ্রাকনোজ", "Dark, expanding leaf lesions; check leaf edges and veins."], ["Phytophthora leaf rot", "ফাইটোফথোরা পাতাপচা", "Water-soaked lesions that expand rapidly in humid conditions."]],
      yellow: [["Foot rot", "গোড়া পচা", "Yellowing with collar/root decay."], ["Nutrient deficiency", "পুষ্টির ঘাটতি", "Uniform or interveinal chlorosis; soil/leaf test needed."]],
      wilt: [["Phytophthora foot rot", "ফাইটোফথোরা গোড়া পচা", "Collar rot and rapid vine wilt, often in wet conditions."], ["Fusarium wilt", "ফিউজেরিয়াম ঢলে পড়া", "Progressive wilt; vascular inspection needed."]],
      pests: [["Scale insects", "স্কেল পোকা", "Small attached scales on stems/leaf undersides."], ["Mealybugs", "মিলিবাগ", "White waxy colonies on vines and leaf axils."]],
      growth: [["Foot rot", "গোড়া পচা", "Weak vines and basal decay."], ["Root-knot nematode", "রুট-নট নেমাটোড", "Root galls and poor vine growth."]]
    },
    flowers_nursery: {
      spots: [["Alternaria leaf spot", "অল্টারনারিয়া পাতার দাগ", "Dark circular spots, often with concentric rings."], ["Powdery mildew", "পাউডারি মিলডিউ", "White powdery growth on leaves and shoots."]],
      yellow: [["Root rot", "শিকড় পচা", "Yellowing with dark/soft roots and wet growing media."], ["Nutrient deficiency", "পুষ্টির ঘাটতি", "Patterned chlorosis; confirm with media/soil and leaf testing."]],
      wilt: [["Fusarium wilt", "ফিউজেরিয়াম ঢলে পড়া", "Progressive wilt with vascular browning."], ["Pythium root rot", "পাইথিয়াম শিকড় পচা", "Seedling collapse and soft roots in wet media."]],
      pests: [["Aphids", "জাব পোকা", "Colonies on tender buds and shoots."], ["Two-spotted spider mite", "স্পাইডার মাইট", "Fine stippling/webbing, especially on leaf undersides."]],
      growth: [["Damping-off", "ড্যাম্পিং-অফ", "Seedlings collapse at the soil line."], ["Root-knot nematode", "রুট-নট নেমাটোড", "Root galls and uneven nursery growth."]]
    },
    vegetables: null,
    other: null
  };

  function copyCrop(sourceCrop) {
    return sourceCrop ? JSON.parse(JSON.stringify(sourceCrop)) : null;
  }
  db.malta = copyCrop(db.citrus);
  db.fruit = copyCrop(db.guava);
  db.cauliflower = copyCrop(db.cabbage);
  db.pumpkin = copyCrop(db.cucumber);
  db.bottle_gourd = copyCrop(db.cucumber);
  db.bitter_gourd = copyCrop(db.cucumber);
  db.vegetables = null;

  const cropAliases = {
    malta: "Citrus / Malta", fruit: "Other fruit crop", cauliflower: "Cauliflower",
    pumpkin: "Pumpkin / squash", bottle_gourd: "Bottle gourd", bitter_gourd: "Bitter gourd"
  };
  const text = (en, bn) => (document.documentElement.lang || "").toLowerCase().startsWith("bn") ? bn : en;
  const escape = value => String(value).replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
  const sourceGroup = crop => crop === "rice" ? "rice" : crop === "potato" ? "potato" : ["maize","wheat"].includes(crop) ? "field" : ["tomato","brinjal","chilli","potato","onion","garlic","cabbage","cauliflower","cucumber","pumpkin","bottle_gourd","okra","bitter_gourd","ginger","turmeric","betel"].includes(crop) ? "vegetables" : "horticulture";

  function appendCandidates() {
    if (!report.textContent.trim()) return;
    // Reconcile the legacy generic disclaimer with the new preliminary shortlist.
    report.querySelectorAll(".notice").forEach(node => {
      if (/before naming a disease|রোগের নাম নির্ধারণের আগে/i.test(node.textContent)) {
        node.textContent = text(
          "Important limitation: this shortlist contains possible causes only; it does not confirm a disease. Obtain local expert assessment before treating or recording any cause as confirmed. Never guess pesticide or fertiliser doses.",
          "গুরুত্বপূর্ণ সীমাবদ্ধতা: এই তালিকায় শুধু সম্ভাব্য কারণ দেখানো হয়েছে; কোনো রোগ নিশ্চিত করা হয়নি। চিকিৎসা বা কোনো কারণকে নিশ্চিত হিসেবে নথিভুক্ত করার আগে স্থানীয় বিশেষজ্ঞের মূল্যায়ন নিন। কীটনাশক/সারের মাত্রা অনুমান করবেন না।"
        );
      }
    });
    const old = report.querySelector(".crop-disease-candidates");
    if (old) old.remove();
    const crop = cropSelect.value;
    const symptom = symptomSelect.value;
    const records = db[crop] && db[crop][symptom];
    const section = document.createElement("section");
    section.className = "crop-disease-candidates";
    section.dataset.crop = crop;
    section.dataset.symptom = symptom;
    section.style.cssText = "margin:14px 0;padding:14px;border:1px solid #d9e6d6;border-left:4px solid #5b8d61;border-radius:10px;background:#fbfdf8;break-inside:avoid";
    const heading = document.createElement("h5");
    heading.textContent = text("Possible diseases or pest problems (preliminary)", "সম্ভাব্য রোগ বা পোকার সমস্যা (প্রাথমিক মূল্যায়ন)");
    section.append(heading);
    const note = document.createElement("p");
    note.textContent = text(
      "These are crop-and-symptom-based possibilities for checking—not a diagnosis and not an image-based finding. More than one cause can look similar.",
      "ফসল ও নির্বাচিত লক্ষণের ভিত্তিতে এগুলো যাচাইযোগ্য সম্ভাবনা—নিশ্চিত রোগ নির্ণয় বা ছবি দেখে শনাক্তকরণ নয়। একাধিক কারণের লক্ষণ একই রকম হতে পারে।"
    );
    section.append(note);
    if (!records || !records.length || crop === "other" || crop === "vegetables" || crop === "fruit") {
      const p = document.createElement("p");
      p.textContent = text(
        "Not enough crop-specific evidence is available for a responsible shortlist. Record the exact crop/variety and obtain local extension or laboratory assessment before assigning disease names.",
        "দায়িত্বশীলভাবে সম্ভাব্য রোগের নাম দেওয়ার মতো নির্দিষ্ট তথ্য এখানে যথেষ্ট নয়। সঠিক ফসল/জাত নথিভুক্ত করুন এবং রোগের নাম নির্ধারণের আগে স্থানীয় কৃষি সম্প্রসারণ কর্মকর্তা বা পরীক্ষাগারের মূল্যায়ন নিন।"
      );
      section.append(p);
    } else {
      const list = document.createElement("ol");
      records.slice(0, 2).forEach(([enName, bnName, clue]) => {
        const li = document.createElement("li");
        const strong = document.createElement("strong");
        strong.textContent = text(enName, bnName);
        const detail = document.createElement("p");
        detail.textContent = text("Why to check: " + clue, "যে কারণে যাচাই করবেন: " + clue);
        li.append(strong, detail);
        list.append(li);
      });
      section.append(list);
    }
    const verification = document.createElement("p");
    verification.textContent = text(
      "Verification: compare the listed clues with the whole plant, affected and healthy plants, crop stage and field conditions. Ask the local DAE/extension officer or a plant clinic to confirm.",
      "যাচাই: পুরো গাছ, আক্রান্ত ও সুস্থ গাছ, ফসলের পর্যায় ও জমির অবস্থা মিলিয়ে লক্ষণগুলো পরীক্ষা করুন। নিশ্চিত হওয়ার জন্য স্থানীয় DAE/কৃষি সম্প্রসারণ কর্মকর্তা বা প্ল্যান্ট ক্লিনিকের সহায়তা নিন।"
    );
    section.append(verification);
    const sourceTitle = document.createElement("strong");
    sourceTitle.textContent = text("Reference starting points: ", "তথ্যসূত্র যাচাইয়ের সূচনা: ");
    section.append(sourceTitle);
    const reviewDate = document.createElement("span");
    reviewDate.textContent = text("Reference review date: 26 Dec 2026. Links are starting points; not every crop/symptom pair has a dedicated linked fact sheet.", "তথ্যসূত্র পর্যালোচনার তারিখ: ২৬ ডিসেম্বর ২০২৬। লিংকগুলো প্রাথমিক তথ্যসূত্র; প্রতিটি ফসল/লক্ষণ জুটির জন্য আলাদা তথ্যপত্র সংযুক্ত নেই।");
    section.append(reviewDate);
    const links = document.createElement("div");
    links.className = "help-sources";
    const group = sourceGroup(crop);
    const selected = (sources[group] || sources.horticulture).slice();
    if (crop !== "rice") selected.unshift(sources.bangladesh[0]);
    selected.forEach(source => {
      const a = document.createElement("a");
      a.href = source.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = source.label + " ↗";
      links.append(a);
    });
    section.append(links);
    const disclaimer = document.createElement("p");
    disclaimer.className = "photo-quality-note";
    disclaimer.textContent = text(
      "No disease probability or confidence percentage is calculated. Do not select pesticides or fertiliser from this shortlist; never infer a dose. Follow official product labels only after a qualified local recommendation.",
      "এখানে রোগের সম্ভাবনা বা confidence percentage গণনা করা হয় না। এই তালিকা দেখে কীটনাশক বা সার নির্বাচন করবেন না; কোনো মাত্রা অনুমান করবেন না। যোগ্য স্থানীয় বিশেষজ্ঞের পরামর্শের পর কেবল সরকারি অনুমোদিত পণ্যের লেবেল অনুসরণ করুন।"
    );
    section.append(disclaimer);
    report.append(section);
  }

  form.addEventListener("submit", () => window.setTimeout(appendCandidates, 0), true);
})();
