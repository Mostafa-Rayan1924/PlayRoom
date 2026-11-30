/**
 * بنك أسئلة "فيلم بالإيموجي" — أفلام ومسلسلات مصرية فقط. محلي بالكامل، من غير أي طلب شبكة.
 * كل صف: [التصنيف, الصعوبة, الإيموجي, الاسم, إجابات بديلة, تلميح (اختياري)]
 * التصنيف: c = أفلام مصرية كلاسيكية، m = أفلام مصرية حديثة، s = مسلسلات مصرية
 * الصعوبة: e = سهل، m = متوسط، h = صعب
 * الـ id بيتولّد من الترتيب (emc-001 …) وفيه اختبار بيتأكد إنه مش مكرر.
 */
const CAT = { c: 'classic', m: 'modern', s: 'series' };
const DIFF = { e: 'easy', m: 'medium', h: 'hard' };

const ROWS = [
  // ---------- أفلام مصرية كلاسيكية ----------
  ['c', 'e', '🎓🎤💃👩', 'خلي بالك من زوزو', ['خلى بالك من زوزو', 'Khalli Balak Min Zouzou', 'Khalli Balak men Zouzou'], 'سعاد حسني وطالبة جامعية بتغني'],
  ['c', 'e', '🌳👦🎶', 'أبي فوق الشجرة', ['ابى فوق الشجرة', 'Abi Fawq al-Shajara', 'Abi Fok El Shagara'], 'عبد الحليم حافظ ونادية لطفي'],
  ['c', 'e', '🔫🍢🏛️', 'الإرهاب والكباب', ['الارهاب والكباب', 'الإرهاب و الكباب', 'El Irhab wal Kabab', 'Terrorism and Kebab'], 'عادل إمام ومجمع التحرير'],
  ['c', 'm', '🚌🔧😔', 'سواق الأتوبيس', ['سواق الاتوبيس', 'Sawwaq El Otobis', 'The Bus Driver'], 'نور الشريف وسواق بيكافح عشان أسرته'],
  ['c', 'm', '🌾🐎🌅', 'الأرض', ['Al Ard', 'El Ard', 'The Land', 'الارض'], 'فلاحين بيدافعوا عن أرضهم، ليوسف شاهين'],
  ['c', 'm', '🚂🥤🔩', 'باب الحديد', ['Bab El Hadid', 'Cairo Station', 'محطة القاهرة'], 'قناوي وهنومة في محطة رمسيس'],
  ['c', 'h', '⚰️🏺🌙', 'المومياء', ['El Mummia', 'The Mummy', 'Al Mummia', 'المومياء'], 'شادي عبد السلام وسرقة الآثار'],
  ['c', 'h', '🌫️🏇😨', 'شيء من الخوف', ['شئ من الخوف', 'Shay2 Men El Khouf', 'Something of Fear'], 'عتريس وفؤادة'],
  ['c', 'm', '⚔️🕌🛡️', 'الناصر صلاح الدين', ['El Naser Salah El Din', 'Saladin the Victorious', 'الناصر صلاح الدين الأيوبي'], 'يوسف شاهين والحروب الصليبية'],
  ['c', 'm', '💔🎖️👑', 'رد قلبي', ['Rod Qalbi', 'Rod Alby', 'Give Me Back My Heart'], 'حب بين ابن جنايني وأميرة قبل الثورة'],
  ['c', 'm', '🌉🌃🚶‍♂️', 'بين القصرين', ['Bayn El Qasrayn', 'Bein El Qasreen', 'Between Two Palaces'], 'سي السيد وعيلته من ثلاثية نجيب محفوظ'],
  ['c', 'h', '🐺🐕🌃', 'اللص والكلاب', ['اللص و الكلاب', 'El Lis wel Kilab', 'The Thief and the Dogs'], 'سعيد مهران بعد الخروج من السجن'],
  ['c', 'h', '🛶🌙🗣️', 'ثرثرة فوق النيل', ['Tharthara Fawq El Nil', 'Adrift on the Nile', 'ثرثره فوق النيل'], 'عوامة وسهرة أصحاب'],
  ['c', 'm', '🐦🌑🏞️', 'دعاء الكروان', ['Doaa El Karawan', 'Do3a2 El Karawan', 'The Nightingale\'s Prayer'], 'فاتن حمامة ورواية لطه حسين'],
  ['c', 'm', '🎻😢🏚️', 'بداية ونهاية', ['بدايه ونهايه', 'Bidaya wa Nihaya', 'Beginning and End'], 'أسرة فقيرة بعد موت الأب'],
  ['c', 'h', '🏢👔🎓', 'القاهرة 30', ['القاهرة ٣٠', 'القاهره 30', 'Cairo 30', 'El Qahira 30'], 'من رواية القاهرة الجديدة'],
  ['c', 'e', '🍼👰🎂', 'أم العروسة', ['ام العروسه', 'Om El Aroosa', 'Umm el-Arousa'], 'عماد حمدي وتجهيز بنت للفرح'],
  ['c', 'm', '🏠🤫🕵️‍♂️', 'في بيتنا رجل', ['Fi Baitina Ragul', 'Fi Beitna Ragol', 'In Our House There Is a Man'], 'مناضل هارب بيتخبى في بيت عيلة'],
  ['c', 'm', '⛓️🗣️👥', 'الكرنك', ['El Karnak', 'Al-Karnak', 'Karnak'], 'سجن سياسي بعد النكسة'],
  ['c', 'm', '🌿🏜️😢', 'الحرام', ['El Haram', 'The Sin', 'Al Haram'], 'فاتن حمامة وعاملة التراحيل'],
  ['c', 'm', '👨‍👩‍👧💍🌸', 'الزوجة الثانية', ['الزوجه الثانيه', 'El Zawga El Thanya', 'The Second Wife'], 'العمدة وفاطمة'],
  ['c', 'm', '🌾🔫⚖️', 'صراع في الوادي', ['Seraa Fil Wadi', 'Struggle in the Valley', 'Sera3 fel Wadi'], 'عمر الشريف وفاتن حمامة'],
  ['c', 'm', '🚪🔓🌊', 'الباب المفتوح', ['El Bab El Maftouh', 'The Open Door', 'Al Bab Al Maftouh'], 'فاتن حمامة وبنت بتواجه التقاليد'],
  ['c', 'h', '👨‍🦯🏍️🌃', 'الكيت كات', ['Al Kit Kat', 'El Kit Kat', 'Kit Kat', 'كيت كات'], 'شيخ حسني الأعمى وموتوسيكل'],
  ['c', 'h', '🧍‍♂️🪖⛓️', 'البريء', ['El Bari2', 'The Innocent', 'El Bari', 'Al Bari2'], 'أحمد زكي ومجند بسيط في سجن سياسي'],
  ['c', 'e', '🚗🎓😂💍', 'عفريت مراتي', ['Afrit Merati', 'Afreet Merati', 'My Wife the Ghost'], 'شادية وصلاح ذو الفقار'],
  ['c', 'e', '👔👩‍💼🏢😂', 'مراتي مدير عام', ['Merati Modir Aam', 'My Wife Is a General Manager', 'مراتى مدير عام'], 'شادية وصلاح ذو الفقار'],
  ['c', 'e', '🎶👦💃🌹', 'غزل البنات', ['Ghazal El Banat', 'Ghazal al-Banat'], 'نجيب الريحاني وليلى مراد'],
  ['c', 'e', '🪖😂👦', 'إسماعيل ياسين في الجيش', ['اسماعيل ياسين في الجيش', 'Ismail Yassin fil Gaish', 'Ismail Yassin in the Army'], 'كوميديا عسكرية'],
  ['c', 'h', '🏰🌃👩‍🦰👑', 'امبراطورية ميم', ['إمبراطورية ميم', 'Empire M', 'Emberatoreyat Meem', 'امبراطوريه ميم'], 'فاتن حمامة وأم أرملة بتربي أولادها'],
  ['c', 'h', '🏨🌊🇪🇬🕵️', 'ميرامار', ['Miramar', 'Miramaar'], 'بنسيون في إسكندرية، عن رواية نجيب محفوظ'],
  ['c', 'm', '🏆👊🌹', 'الفتوة', ['El Fatwa', 'Al Fatwa', 'The Bully', 'The Champion'], 'فريد شوقي وسوق الخضار'],
  ['c', 'm', '🦅😢🌅', 'العصفور', ['El Asfour', 'Al Asfour', 'The Sparrow'], 'يوسف شاهين وهزيمة ٦٧'],
  ['c', 'h', '🌆🎬🏛️', 'إسكندرية ليه', ['اسكندرية ليه', 'Alexandria Why', 'Iskindiria Leh', 'Alexandria... Why?'], 'يوسف شاهين وإسكندرية الأربعينات'],
  ['c', 'h', '🏰🎖️🇫🇷', 'وداعا بونابرت', ['الوداع يا بونابرت', 'Adieu Bonaparte', 'Wadaa Bonaparte', 'وداعاً بونابرت'], 'يوسف شاهين وحملة نابليون'],
  ['c', 'm', '🎾🧤💼', 'الأيدي الناعمة', ['الايدي الناعمة', 'El Ayady El Naema', 'Soft Hands'], 'أحمد مظهر وأمير مفلس بيشتغل'],
  ['c', 'm', '❤️🛶🌿', 'نهر الحب', ['Nahr El Hob', 'River of Love', 'Nahr al-Hub'], 'فاتن حمامة وعمر الشريف'],
  ['c', 'h', '🌹🏝️🥀', 'أميرة حبي أنا', ['اميره حبي انا', 'Amira Hobbi Ana', 'Princess of My Love'], 'سعاد حسني وحسين فهمي'],
  ['c', 'm', '🐺😈🚔', 'العار', ['El Ar', 'Al Aar', 'The Shame'], 'ثلاث إخوة وسر العيلة'],
  ['c', 'e', '🗡️👹🌃', 'شمس الزناتي', ['Shams El Zenaty', 'Shams El Zanaty', 'Shams Al-Zanati'], 'عادل إمام وبلطجي كبير'],
  ['c', 'h', '⚽🎽🏙️', 'الحريف', ['El Harif', 'Al Harif', 'The Craftsman'], 'عادل إمام وكرة الشارع'],
  ['c', 'm', '🕊️🔪🎓', 'طيور الظلام', ['Toyour El Zalam', 'Birds of Darkness', 'Toyor El Zalam'], 'عادل إمام وكوميديا سياسية'],

  // ---------- أفلام مصرية حديثة ----------
  ['m', 'e', '👨‍🦲🧠🤪💃', 'اللمبي', ['El Limby', 'El Lembi', 'اللمبى', 'Limbi'], 'محمد سعد'],
  ['m', 'e', '☕🥰🇪🇬', 'عسل أسود', ['Asal Eswed', 'Asal Aswad', 'Black Honey'], 'أحمد حلمي وأمريكي راجع مصر'],
  ['m', 'e', '🚌🏖️😂', 'إسماعيلية رايح جاي', ['اسماعيلية رايح جاي', 'Ismailia Rayeh Gayy', 'Ismailia Rayah Gay'], 'محمد فؤاد ومحمد هنيدي'],
  ['m', 'e', '🧔🏽🎓🇺🇸', 'صعيدي في الجامعة الأمريكية', ['صعيدى فى الجامعة الامريكية', 'Saidi fi al Gamaa al Amrikia', 'Saidi Fel Gamaa El Amrikia'], 'هنيدي وجامعة مكلفة'],
  ['m', 'e', '🌷🇳🇱😂', 'همام في أمستردام', ['همام فى امستردام', 'Hammam fi Amsterdam', 'Hamam in Amsterdam'], 'هنيدي وهولندا'],
  ['m', 'e', '🎤🎸👦', 'ميدو مشاكل', ['Meddo Mashakel', 'Mido Mashakel', 'Medo Mashakel'], 'أحمد حلمي وشاب بيعمل مشاكل لأبوه'],
  ['m', 'e', '🙏😂🤝', 'آسف على الإزعاج', ['اسف على الازعاج', 'Asef Ala El Ezaag', 'Sorry for the Disturbance'], 'أحمد حلمي ومهندس طيران عبقري'],
  ['m', 'e', '👑💯🎁', 'ألف مبروك', ['الف مبروك', 'Alf Mabrouk', 'A Thousand Congratulations'], 'أحمد حلمي ويوم فرحه بيتكرر'],
  ['m', 'm', '🥋🇨🇳🤣', 'زكي شان', ['Zaki Chan', 'Zaki Shan', 'زكى شان'], 'كوميديا أحمد حلمي'],
  ['m', 'm', '🍔🧍‍♂️📏', 'اكس لارج', ['X Large', 'XL', 'XLarge', 'أكس لارج', 'إكس لارج'], 'أحمد حلمي والوزن'],
  ['m', 'm', '🚗🔫👨‍👦‍👦', 'أولاد رزق', ['Welad Rizk', 'Awlad Rizk', 'ولاد رزق', 'اولاد رزق', 'Sons of Rizk'], 'عيلة وعربيات وسرقة'],
  ['m', 'm', '🪖🇪🇬💥', 'الممر', ['El Mamar', 'The Passage', 'Al Mamar', 'الممر'], 'حرب الاستنزاف'],
  ['m', 'm', '🧔🧞⚔️', 'كيرة والجن', ['Kira wel Gin', 'Kira & El Gin', 'Kira and El Gin', 'كيرة و الجن'], 'مقاومة في العشرينات'],
  ['m', 'h', '🏢🇪🇬🕌', 'عمارة يعقوبيان', ['Omarat Yaaqoubian', 'The Yacoubian Building', 'Yacoubian Building', 'عماره يعقوبيان'], 'عمارة في وسط القاهرة'],
  ['m', 'm', '☪️✝️🤝', 'حسن ومرقص', ['Hassan we Morcos', 'Hassan wa Morcos', 'Hassan and Marcus', 'حسن و مرقص'], 'عادل إمام وعمر الشريف'],
  ['m', 'h', '🥷⚪🏚️', 'إبراهيم الأبيض', ['Ibrahim El Abyad', 'Ibrahim the White', 'ابراهيم الابيض'], 'أحمد السقا وعالم الجريمة'],
  ['m', 'h', '🌪️🏢🚓', 'هي فوضى', ['Heya Fawda', 'Hiya Fawda', 'Chaos, This is', 'هى فوضى'], 'يوسف شاهين وخالد يوسف'],
  ['m', 'h', '👩‍🦰📖🌙', 'احكي يا شهرزاد', ['احكى يا شهرزاد', 'Ehky Ya Shahrazad', 'Tell Me Shahrazad', 'Scheherazade Tell Me a Story'], 'فيلم عن مذيعة وحكايات نساء'],
  ['m', 'e', '👵🏻🤣🏡', 'تيته رهيبة', ['Teta Rahiba', 'Tita Rahiba', 'تيتة رهيبة'], 'أحمد حلمي وجدة'],
  ['m', 'm', '🐘🔵🧪', 'الفيل الأزرق', ['El Feel El Azraq', 'The Blue Elephant', 'الفيل الازرق'], 'كريم عبد العزيز ودكتور نفسي'],
  ['m', 'm', '🌹☕💔', 'هيبتا', ['Heptameron', 'Hepta', 'هيبتا المحاضرة الأخيرة', 'Hepta The Last Lecture'], 'المحاضرة الأخيرة عن الحب'],
  ['m', 'm', '💃🌃🎭', 'كباريه', ['Cabaret', 'Kabarih', 'Kabareeh'], 'ليلة واحدة في كباريه'],
  ['m', 'e', '🏝️🔫🚤', 'الجزيرة', ['El Gezira', 'The Island', 'Al Gezira'], 'أحمد السقا وتاجر مخدرات'],
  ['m', 'e', '🧑‍🏫👨‍🏫🤪', 'الناظر', ['El Nazer', 'The Principal', 'Al Nazer'], 'علاء ولي الدين وكوميديا مدرسية'],
  ['m', 'm', '🎞️🍿👨‍👩‍👦', 'بحب السيما', ['Bahib El Cima', 'I Love Cinema', 'Bahebb El Cinema', 'بحب السينما'], 'أب متدين وابنه بيحب الأفلام'],
  ['m', 'm', '🌙🏙️🇮🇶💥', 'ليلة سقوط بغداد', ['Leilet Soqout Baghdad', 'The Night Baghdad Fell'], 'محمد سعد وفيلم عن حرب العراق'],
  ['m', 'h', '🚌👩‍🦱🚨', '678', ['٦٧٨', 'Sitta Sabaa Tamaniya', '678 film'], 'التحرش في المواصلات'],
  ['m', 'm', '⏰📱🌙', 'ساعة ونص', ['Saa We Nos', 'Sa3a w Nos', 'ساعه ونص', 'An Hour and a Half'], 'قطر ومصير ناس مختلفة'],
  ['m', 'm', '🏙️👭🎶', 'بنات وسط البلد', ['Banat Wust El Balad', 'Girls of Downtown', 'Banat Wasat El Balad'], 'بنات في قلب القاهرة'],
  ['m', 'e', '🌙🥂💕', 'سهر الليالي', ['Sahar El Layali', 'Sahar Al Layali', 'Sleepless Nights'], 'أربعة أزواج وليلة سهر'],
  ['m', 'm', '💎🔪🔥', 'تراب الماس', ['Torab El Mas', 'Turab Al Mas', 'Diamond Dust'], 'عن رواية لأحمد مراد'],
  ['m', 'm', '🏠🕵️‍♂️🇮🇱', 'ولاد العم', ['Welad El Am', 'Awlad El Am', 'Cousins', 'اولاد العم'], 'مصري ومهمة جاسوسية'],
  ['m', 'e', '🏢🇮🇱🧳😂', 'السفارة في العمارة', ['El Safara Fil Omara', 'The Embassy in the Building', 'Embassy in the Building', 'السفاره فى العماره'], 'عادل إمام وسفارة بجانب شقته'],
  ['m', 'm', '🛍️🕵️🌃', 'مافيا', ['Mafia', 'Mafya', 'مافيا'], 'أحمد السقا ومنى زكي'],
  ['m', 'm', '🕌📚🎓', 'مولانا', ['Mawlana', 'Molana', 'Maulana'], 'عمرو سعد وإمام مشهور'],
  ['m', 'h', '🚔🧍‍♀️🚨', 'اشتباك', ['Eshtebak', 'Clash', 'Ishtibak'], 'عربة ترحيلات بعد ٣٠ يونيو'],

  // ---------- مسلسلات مصرية ----------
  ['s', 'e', '🏘️👨‍👩‍👧‍👦🕰️', 'ليالي الحلمية', ['Layali El Helmeya', 'Layaly El Helmeya', 'ليالى الحلمية', 'Nights of Al-Helmeya'], 'سليمان غانم وعيلة في حي الحلمية'],
  ['s', 'e', '🕵️‍♂️🇮🇱🇪🇬', 'رأفت الهجان', ['Raafat El Haggan', 'Rafat El Hagan', 'Raafat Al Haggan', 'The Man from Cairo'], 'محمود عبد العزيز وجاسوس مصري'],
  ['s', 'e', '👨‍👩‍👧‍👦💰😢', 'الشهد والدموع', ['El Shahd wel Domoa', 'Al Shahd Wal Dumoa', 'الشهد و الدموع', 'Honey and Tears'], 'مسلسل رمضاني كلاسيكي'],
  ['s', 'm', '💵👦👨‍👦', 'المال والبنون', ['El Mal wel Banoun', 'Al Mal Wal Banoun', 'المال و البنون'], 'يحيى الفخراني وعيلة الأخوات'],
  ['s', 'm', '🏳️👩‍🏫🏘️', 'الراية البيضا', ['El Raya El Beda', 'El Raya El Bayda', 'Al Raya Al Bayda'], 'مسلسل من الثمانينات'],
  ['s', 'e', '👔👨‍👦🧥', 'لن أعيش في جلباب أبي', ['لن اعيش في جلباب ابي', 'Len A3ish Fi Galabab Abi', 'I Will Not Live in My Father\'s Gown', 'جلباب أبي'], 'نور الشريف وعبد الغفور البرعي'],
  ['s', 'e', '👨‍👩‍👧‍👦💍🏠', 'عائلة الحاج متولي', ['Aelet El Haj Metwally', 'Ailet El Hag Metwally', 'Haj Metwally Family', 'عايلة الحاج متولي'], 'نور الشريف وأربع زوجات'],
  ['s', 'm', '🎨🏺🌃', 'أرابيسك', ['Arabesque', 'Arabesk', 'ارابيسك'], 'صلاح السعدني وحسن أرابيسك'],
  ['s', 'h', '🌅🏙️🇪🇬🕰️', 'زيزينيا', ['Zizinia', 'Zezenia', 'Zizinya'], 'إسكندرية وعيلة أجنبية ومصرية'],
  ['s', 'h', '🍬🏘️🕌', 'بوابة الحلواني', ['Bawabet El Halawany', 'Bawabat Al Halwani', 'Bawabet El Helwany'], 'مسلسل رمضاني قديم'],
  ['s', 'e', '⛰️🐺🔫', 'ذئاب الجبل', ['Dhiab El Gabal', 'Zeab El Gabal', 'Dheab El Gabal', 'Wolves of the Mountain'], 'مسلسل صعيدي من التسعينات'],
  ['s', 'h', '📚🕌🕵️', 'الجماعة', ['El Gamaa', 'Al Gamaa', 'The Group', 'The Brotherhood'], 'مسلسل عن تاريخ جماعة سياسية'],
  ['s', 'm', '🪖💥🇪🇬', 'الاختيار', ['El Ekhtiar', 'Al Ikhtiyar', 'The Choice', 'الاختيار 1'], 'مسلسل عن الجيش والشرطة'],
  ['s', 'e', '🕋🗡️🏔️', 'الحشاشين', ['El Hashasheen', 'Al Hashashin', 'Hashashin', 'The Assassins', 'Kingdom of Assassins'], 'حسن الصباح والقلعة'],
  ['s', 'e', '🧔🏻🏘️🔫', 'جعفر العمدة', ['Gaafar El Omda', 'Jaafar El Omda', 'Gafar El Omda', 'جعفر العمده'], 'محمد رمضان وعمدة'],
  ['s', 'm', '🏔️🐺💪', 'موسى', ['Moussa', 'Musa', 'Mousa', 'Moosa'], 'محمد رمضان'],
  ['s', 'e', '🚓🔗🚔', 'كلبش', ['Kalabsh', 'Kalbsh', 'Kelbesh', 'Handcuffs'], 'أمير كرارة وضابط شرطة'],
  ['s', 'm', '🩸🏺👨‍👩‍👧', 'سلسال الدم', ['Silsal El Dam', 'Selsal El Dam', 'سلسال الدم', 'Blood Chain'], 'عيلة وصراع'],
  ['s', 'e', '🧔‍♂️🤡🏘️', 'الكبير أوي', ['El Kebeer Awi', 'El Kabir Awi', 'El Kebir Awy', 'الكبير اوي'], 'أحمد مكي وعمدة في الصعيد'],
  ['s', 'e', '👨‍🦲👩👩👩👩👩👩', 'راجل وست ستات', ['Ragel We Set Setat', 'Rajel w Set Setat', 'Ragul wa Sit Sitat', 'راجل و ست ستات'], 'سيت كوم ست بنات وراجل'],
  ['s', 'e', '👨‍👩‍👧‍👦🏠😂🗂️', 'يوميات ونيس', ['Yawmiyat Wanis', 'Yomiyat Wanis', 'Wanis Diaries', 'يوميات ونيس'], 'محمد صبحي وعيلة الأستاذ ونيس'],
  ['s', 'e', '🌑👨‍🦲🕰️👰', 'أبو العروسة', ['Abu El Aroosa', 'Abou El Arousa', 'ابو العروسة', 'Abo El Aroosa'], 'أب وجهاز بنته'],
  ['s', 'm', '👨‍🦳🌾🏘️', 'شيخ العرب همام', ['Sheikh El Arab Hammam', 'Sheikh Al Arab Hammam', 'شيخ العرب همام'], 'يحيى الفخراني وعرب الصعيد'],
  ['s', 'h', '🌅🗣️🏘️', 'حديث الصباح والمساء', ['Hadith El Sabah wel Masaa', 'Hadeeth El Sabah wel Masaa', 'Morning and Evening Talk', 'حديث الصباح و المساء'], 'عن رواية لنجيب محفوظ'],
  ['s', 'm', '🕺👑🚗🏃‍♂️', 'الأسطورة', ['El Ostoura', 'Al Ostora', 'The Legend', 'الاسطورة'], 'محمد رمضان ورفاعي الدسوقي'],
  ['s', 'm', '🐺🏚️🥷', 'ابن حلال', ['Ibn Halal', 'Ebn Halal', 'Ibn Halaal'], 'محمد رمضان'],
  ['s', 'm', '🥷🌃👑', 'الدالي', ['El Dally', 'El Daly', 'Al Dali'], 'يحيى الفخراني'],
  ['s', 'm', '🧞🔔🕯️', 'المداح', ['El Maddah', 'Al Maddah', 'The Maddah', 'المداح'], 'حمادة هلال وعالم الجن'],
  ['s', 'h', '🕌💍🎻', 'أفراح القبة', ['Afrah El Qobba', 'Afrah Al Qubba', 'Weddings of the Dome', 'افراح القبة'], 'عن رواية لنجيب محفوظ'],
  ['s', 'h', '🌹📺🏙️', 'حارة اليهود', ['Haret El Yahud', 'Haret El Yahood', 'The Jewish Alley', 'Jewish Quarter'], 'حي في القاهرة القديمة'],
  ['s', 'm', '🕵️‍♀️🌃👗', 'تحت الوصاية', ['Taht El Wesaya', 'Taht Al Wisaya', 'Under Guardianship', 'تحت الوصايه'], 'منى زكي وأرملة ووصاية'],
  ['s', 'e', '👩‍🏫⚖️💔', 'ضمير أبلة حكمت', ['Damir Abla Hekmat', 'Damir Abla Hikmat', 'ضمير ابلة حكمت', 'Conscience of Abla Hekmat'], 'فاتن حمامة ومسلسلها الشهير'],

];

function build() {
  const seen = new Set();
  return ROWS.map(([c, d, emojis, title, alts, hint], idx) => {
    const id = `emc-${String(idx + 1).padStart(3, '0')}`;
    if (seen.has(id)) throw new Error(`id مكرر: ${id}`);
    seen.add(id);
    return {
      id,
      emojis,
      title,
      answers: [title, ...alts],
      difficulty: DIFF[d],
      category: CAT[c],
      hint: hint || '',
    };
  });
}

export const QUESTIONS = build();
