// Dars mavzulari. `lesson` — AI o'chiq bo'lganda ishlatiladigan tayyor ssenariy.
export const TOPICS = [
  {
    id: 'amir-temur',
    title: 'Amir Temur va buyuk saltanat',
    period: '1336–1405',
    region: 'uz',
    icon: 'crown',
    lesson: {
      intro:
        'Assalomu alaykum, aziz tinglovchi! Ko‘zingizni yuming va tasavvur qiling: 1336-yilning bahori, Kesh yaqinidagi Xo‘ja Ilg‘or qishlog‘i. Barlos beklaridan Amir Tarag‘ay xonadonida o‘g‘il tug‘iladi. Unga Temur, ya’ni temirdek mustahkam degan ism qo‘yishadi. O‘sha paytda Movarounnahr mayda bekliklarga bo‘linib, o‘zaro urushlardan charchagan edi. Yosh Temur aql va sabr bilan atrofiga sodiq insonlarni to‘pladi. 1370-yilda u hokimiyatni qo‘lga oldi va Samarqandni poytaxt qildi. Keyin savdo yo‘llari tiklandi, shaharga eng mohir me’morlar yig‘ildi. 1402-yilda esa Anqara yaqinida u Usmonli sultoni Boyazid Yildirim qo‘shinini yengdi. Yevropa qirollari unga maktub yo‘llay boshladi.',
      question: 'Endi navbat sizga! Amir Temur o‘z saltanatining poytaxti qilib qaysi shaharni tanlagan edi?',
      expectedAnswer: 'Samarqand',
      keywords: ['samarqand', 'samarkand'],
      conclusion:
        'Demak, bugun bir kishining irodasi tarqoq yurtni qanday birlashtirganini ko‘rdik. Amir Temur 1405-yilning fevralida Xitoy yurishi vaqtida O‘trorda vafot etdi, lekin u boshlagan bunyodkorlik nabiralari davrida davom etdi. «Kuch — adolatdadir» degan shior esa hali ham uning nomi bilan yashaydi.',
      facts: ['1336-yil — Xo‘ja Ilg‘or qishlog‘ida tug‘ilgan', '1370-yil — hokimiyat tepasiga keldi', '1402-yil — Anqara jangi g‘alabasi'],
    },
  },
  {
    id: 'jaloliddin',
    title: 'Jaloliddin Manguberdi jasorati',
    period: '1220–1231',
    region: 'uz',
    icon: 'swords',
    lesson: {
      intro:
        'Salom, do‘stim! Bugun sizni 1221-yilga, Sind daryosi bo‘yiga olib boraman. Orqada tez oqar daryo, oldinda Chingizxonning son-sanoqsiz qo‘shini. O‘rtada esa Xorazmshoh Jaloliddin Manguberdi turibdi. Otasi Muhammad Xorazmshoh mamlakatni yo‘qotgan bo‘lsa-da, Jaloliddin taslim bo‘lmadi. U shu yilning o‘zida Parvon jangida mo‘g‘ul sarkardasi Shiki Xutuxuni mag‘lub etgan edi. Bu Chingizxon qo‘shini uchun og‘ir zarba bo‘ldi. Sind bo‘yida kuchlar teng emasdi. Jaloliddin so‘nggi lahzagacha jang qildi, so‘ng oti bilan baland qirg‘oqdan daryoga sakradi va narigi sohilga suzib o‘tdi. Rivoyatga ko‘ra, Chingizxon o‘g‘illariga qarab: «Ota o‘g‘li mana shunday bo‘lsa!» degan ekan.',
      question: 'Qani, bir o‘ylab ko‘ring: Jaloliddin mo‘g‘ul sarkardasi Shiki Xutuxu qo‘shinini qaysi jangda yenggan edi?',
      expectedAnswer: 'Parvon jangi (1221-yil)',
      keywords: ['parvon', 'parvan'],
      conclusion:
        'Jaloliddin umrining oxirigacha, o‘n yil davomida mo‘g‘ullarga qarshi kurashdi va 1231-yilda halok bo‘ldi. U saltanatni qaytara olmadi, ammo Vatan uchun kurash timsoliga aylandi. Bugun O‘zbekistonda uning nomi bilan orden ham atalgan.',
      facts: ['1221-yil — Parvon jangidagi g‘alaba', '1221-yil — Sind daryosi bo‘yidagi jang', '1231-yil — halok bo‘lgan'],
    },
  },
  {
    id: 'ulugbek',
    title: 'Mirzo Ulug‘bek va yulduzlar jadvali',
    period: '1394–1449',
    region: 'uz',
    icon: 'telescope',
    lesson: {
      intro:
        'Xush kelibsiz! Tun. Samarqand uxlayapti. Faqat Ko‘hak tepaligidagi ulkan binoda chiroq o‘chmagan. U yerda hukmdorning o‘zi osmonga qarab, yulduzlarning o‘rnini yozib o‘tiribdi. Bu Amir Temurning nabirasi Mirzo Ulug‘bek. Uning asl ismi Muhammad Tarag‘ay. U Samarqand, Buxoro va G‘ijduvonda madrasalar qurdirdi, atrofiga Qozizoda Rumiy, G‘iyosiddin Koshiy va Ali Qushchi kabi olimlarni to‘pladi. Ular teleskop bo‘lmagan zamonda ulkan burchak o‘lchagich yordamida 1018 ta yulduz o‘rnini aniqladi. Yil uzunligi ham hozirgi hisobdan bir daqiqadan sal ko‘proq farq bilan topildi! Natijalar «Ziji jadidi Ko‘ragoniy» asarida jamlandi.',
      question: 'Savolim shunday: Ulug‘bek va uning shogirdlari nechta yulduzning o‘rnini aniqlagan edi?',
      expectedAnswer: '1018 ta yulduz',
      keywords: ['1018', 'ming o‘n sakkiz', 'bir ming o‘n sakkiz'],
      conclusion:
        'Ulug‘bek 1449-yilda fojiali tarzda halok bo‘ldi, rasadxonasi esa vayron qilindi. Lekin Ali Qushchi uning jadvalini saqlab qoldi va u keyinchalik Yevropada ham nashr etildi. Shohlar taxti unutiladi, ilm esa yulduzlardek qoladi.',
      facts: ['1394-yil — Sultoniya shahrida tug‘ilgan', '1018 ta yulduz jadvali', '1908-yil — rasadxona qoldig‘ini V. Vyatkin topgan'],
    },
  },
  {
    id: 'navoiy',
    title: 'Alisher Navoiy va turkiy til',
    period: '1441–1501',
    region: 'uz',
    icon: 'feather',
    lesson: {
      intro:
        'Assalomu alaykum, so‘z shaydosi! 1441-yil 9-fevral, Hirot shahri. Bu yerda tug‘ilgan bola to‘rt yoshidayoq she’r yod olar, ko‘p o‘tmay o‘zi ham yoza boshlar edi. O‘sha davrda ko‘pchilik katta she’riyat faqat fors tilida bo‘ladi, deb hisoblardi. Alisher Navoiy buning aksini isbotladi. U 1483–1485-yillarda beshta yirik dostondan iborat «Xamsa»ni turkiy tilda yozib tugatdi. «Farhod va Shirin», «Layli va Majnun» shular jumlasidan. Do‘sti Sulton Husayn Boyqaro saroyida vazir bo‘lib, madrasa, shifoxona va ko‘priklar qurdirdi. 1499-yilda esa ikki tilni solishtirib, turkiy tilning boyligini ko‘rsatgan asar yozdi.',
      question: 'Eslab ko‘ring-chi: Navoiyning beshta dostondan iborat mashhur asari qanday nomlanadi?',
      expectedAnswer: '«Xamsa»',
      keywords: ['xamsa', 'hamsa', 'khamsa'],
      conclusion:
        'Navoiy bizga til xalqning qalbi ekanini o‘rgatdi. Uning ikki til muhokamasiga bag‘ishlangan kitobi «Muhokamat ul-lug‘atayn» deb ataladi. Besh asrdan oshdi, ammo Navoiy satrlari hamon o‘qiladi va kuylanadi.',
      facts: ['1441-yil 9-fevral — Hirotda tug‘ilgan', '1483–1485 — «Xamsa» yozilgan', '1499-yil — «Muhokamat ul-lug‘atayn»'],
    },
  },
  {
    id: 'tomaris',
    title: 'To‘maris: massagetlar malikasi',
    period: 'mil. avv. VI asr',
    region: 'uz',
    icon: 'shield',
    lesson: {
      intro:
        'Salom! Bugun ikki yarim ming yil ortga qaytamiz. Orol bo‘yi dashtlarida erkin massaget qabilalari yashar, ularni To‘maris ismli malika boshqarar edi. Yunon tarixchisi Gerodot yozishicha, Eron podshosi Kir II dastlab unga uylanmoqchi bo‘ladi. To‘maris uning asl maqsadi yer ekanini tushunib, rad javobini beradi. Shunda Kir qo‘shin tortib keladi va hiyla ishlatadi: qarorgohida mo‘l-ko‘l sharob va taom qoldirib, chekinadi. Massagetlarning bir qismi, malikaning o‘g‘li Spargapis bilan birga, asir tushadi. Spargapis bu sharmandalikka chidolmay o‘zini halok qiladi. Miloddan avvalgi 530-yilda To‘maris bor kuchini to‘plab jangga kiradi. Kir qo‘shini yengiladi, podshohning o‘zi ham halok bo‘ladi.',
      question: 'Sizga savol: To‘maris qaysi davlat podshosi ustidan g‘alaba qozongan?',
      expectedAnswer: 'Eron (Ahamoniylar) podshosi Kir II',
      keywords: ['kir', 'eron', 'fors', 'ahamoniy', 'axamoniy'],
      conclusion:
        'To‘maris haqidagi hikoyani bizga Gerodot «Tarix» asarida yetkazgan. Unda ona dardi ham, yurt himoyasi ham bor. Ozodlikni sevgan xalqni eng qudratli podshoh ham yenga olmasligini shu voqea eslatib turadi.',
      facts: ['Manba: Gerodot, «Tarix»', 'Mil. avv. 530-yil — hal qiluvchi jang', 'O‘g‘lining ismi — Spargapis'],
    },
  },
  {
    id: 'ipak-yoli',
    title: 'Buyuk Ipak yo‘li',
    period: 'mil. avv. II – mil. XV asr',
    region: 'uz',
    icon: 'route',
    lesson: {
      intro:
        'Qo‘ng‘iroqlar ovozini eshityapsizmi? Bu tuyalar karvoni. U Xitoyning Chan’an shahridan chiqib, O‘rta yer dengizi sari ketyapti. Miloddan avvalgi II asrda Xitoy elchisi Chjan Szyan O‘rta Osiyoga keldi va Farg‘onaning uchqur otlari haqida xabar olib qaytdi. Shundan so‘ng muntazam savdo yo‘li ochildi. Samarqand, Buxoro va Termiz bu yo‘lning yuragi edi. Bu yerlik so‘g‘d savdogarlari shunchalik mashhur ediki, ularning tili karvon yo‘llarida umumiy tilga aylandi. Yo‘l bo‘ylab ipak, qog‘oz, ziravor va shisha bilan birga g‘oyalar, dinlar va kashfiyotlar ham sayohat qilgan. «Ipak yo‘li» degan nomni esa ancha keyin, 1877-yilda nemis olimi Ferdinand fon Rixtgofen bergan.',
      question: 'Ayting-chi, Ipak yo‘lida savdo qilgan, tili karvonlarda umumiy tilga aylangan mahalliy savdogarlar kimlar edi?',
      expectedAnswer: 'So‘g‘d savdogarlari (so‘g‘diylar)',
      keywords: ['so‘g‘d', 'sogd', 'sug‘d'],
      conclusion:
        'Ko‘rdingizmi, Ipak yo‘li faqat mato savdosi emas, xalqlarni bog‘lagan ulkan ko‘prik edi. Dengiz yo‘llari ochilgach uning ahamiyati kamaydi, lekin Samarqand va Buxoroning go‘zalligi o‘sha davrdan bizga meros bo‘lib qoldi.',
      facts: ['Chjan Szyan — mil. avv. II asr elchisi', 'So‘g‘d tili — savdo tili', '1877-yil — F. fon Rixtgofen nom bergan'],
    },
  },
  {
    id: 'bobur',
    title: 'Bobur: Andijondan Agragacha',
    period: '1483–1530',
    region: 'uz',
    icon: 'compass',
    lesson: {
      intro:
        'Assalomu alaykum! Tasavvur qiling, siz o‘n ikki yoshdasiz va birdan butun bir viloyat hukmdoriga aylandingiz. Zahiriddin Muhammad Bobur bilan aynan shunday bo‘lgan. 1494-yilda otasi Umarshayx Mirzo fojiali halok bo‘ldi va u Farg‘ona taxtiga o‘tirdi. Bobur Samarqandni bir necha bor egalladi, ammo Shayboniyxonga boy berdi. Yurtidan ayrilgan shahzoda 1504-yilda Kobulga yo‘l oldi. 1526-yil 21-aprelda esa Panipat dalasida Dehli sultoni Ibrohim Lo‘diyning o‘zinikidan bir necha barobar katta qo‘shinini yengdi. Shu tariqa Hindistonda uch asrdan ortiq yashagan boburiylar saltanatiga asos solindi. Lekin uning yuragi umrbod Andijon qovunlari va bog‘larini qo‘msadi.',
      question: 'Xo‘sh, Bobur Ibrohim Lo‘diy ustidan qaysi jangda g‘alaba qozongan edi?',
      expectedAnswer: 'Panipat jangi (1526-yil)',
      keywords: ['panipat', 'panipot'],
      conclusion:
        'Bobur 1530-yil 26-dekabrda Agrada vafot etdi, qabri Kobulda. U qilich bilan saltanat, qalam bilan esa «Boburnoma»ni yaratdi. Bu asar o‘sha davr tabiati, odamlari va muallifning o‘z xatolari haqida ham rostgo‘y hikoya qiladi.',
      facts: ['1483-yil 14-fevral — Andijonda tug‘ilgan', '1526-yil 21-aprel — Panipat jangi', '«Boburnoma» — nasriy yodgorlik'],
    },
  },
  {
    id: 'jadidlar',
    title: 'Jadidlar: ma’rifat uchun kurash',
    period: 'XIX asr oxiri – 1930-yillar',
    region: 'uz',
    icon: 'book',
    lesson: {
      intro:
        'Salom, bilim izlovchi! XX asr boshi, Samarqand. Bir maktabda bolalar partada o‘tirib, harflarni tovush usulida bir necha oyda o‘rganyapti. Eski maktabda bunga yillar ketardi. Bu yangi usul maktablari, ularni ochganlar esa jadidlar edi. «Jadid» arabcha so‘z bo‘lib, «yangi» degani. Mahmudxo‘ja Behbudiy, Munavvarqori Abdurashidxonov va Abdulla Avloniy darslik yozdi, gazeta chiqardi, teatr ochdi. Behbudiyning «Padarkush» dramasi 1914-yilda sahnaga chiqdi va o‘qimagan o‘g‘il fojiasini ko‘rsatib, xalqni larzaga soldi. 1917-yil noyabrda Qo‘qonda Turkiston Muxtoriyati e’lon qilindi, ammo bolsheviklar uni uch oyga yetmay qonga botirdi.',
      question: 'Savol: «Padarkush» dramasining muallifi kim?',
      expectedAnswer: 'Mahmudxo‘ja Behbudiy',
      keywords: ['behbudiy', 'bexbudiy', 'behbudi'],
      conclusion:
        'Cho‘lpon, Fitrat va Abdulla Qodiriy 1938-yilning oktabrida qatag‘on qurboni bo‘ldi. Lekin ularning orzusi o‘lmadi. Avloniy aytganidek: «Tarbiya bizlar uchun yo hayot — yo mamot, yo najot — yo halokat, yo saodat — yo falokat masalasidir».',
      facts: ['«Jadid» — yangi degani', '1914-yil — «Padarkush» sahnada', '1917-yil — Turkiston Muxtoriyati'],
    },
  },
  {
    id: 'misr',
    title: 'Qadimgi Misr ehromlari',
    period: 'mil. avv. XXVI asr',
    region: 'world',
    icon: 'pyramid',
    lesson: {
      intro:
        'Assalomu alaykum, sayohatchi! Bugun Nil daryosi bo‘yiga boramiz. Miloddan avvalgi XXVI asr. Jazirama quyosh ostida minglab ishchi ulkan tosh bloklarni sudrayapti. Ular fir’avn Xufu uchun maqbara qurmoqda. Yunonlar uni Xeops deb atagan. Ehromga ikki milliondan ortiq tosh blok ketgan, dastlabki balandligi esa qariyb 146 metr bo‘lgan. U deyarli to‘rt ming yil davomida dunyodagi eng baland inshoot bo‘lib turgan! Uzoq vaqt ehromni qullar qurgan deb o‘ylashgan. Ammo arxeologlar ishchilar shaharchasini, ularning novvoyxonasi va qabrlarini topdi. Demak, bu yerda ovqat va haq olgan ishchilar mehnat qilgan.',
      question: 'Qani, ayting: Gizadagi eng katta ehrom qaysi fir’avn uchun qurilgan?',
      expectedAnswer: 'Fir’avn Xufu (Xeops)',
      keywords: ['xufu', 'xeops', 'heops', 'hufu', 'khufu', 'cheops'],
      conclusion:
        'Buyuk ehrom qadimgi dunyoning yetti mo‘jizasidan bugungacha saqlanib qolgan yagonasi. U bizga aniq hisob, tartib va birgalikdagi mehnat nimalarga qodirligini ko‘rsatadi.',
      facts: ['Dastlabki balandligi — taxminan 146 m', '2 milliondan ortiq tosh blok', 'Yetti mo‘jizadan saqlangan yagonasi'],
    },
  },
  {
    id: 'konstantinopol',
    title: 'Konstantinopol fathi',
    period: '1453-yil',
    region: 'world',
    icon: 'landmark',
    lesson: {
      intro:
        'Salom! 1453-yil bahori. Ming yildan beri deyarli yengilmagan devorlar ortida Konstantinopol turibdi. Devor oldida esa atigi yigirma bir yoshli Usmonli sultoni Mehmed II. U ulkan to‘plar quydirdi, lekin shahar Oltin Shox qo‘ltig‘ini zanjir bilan yopib qo‘ygan edi. Shunda sulton aql bovar qilmas buyruq berdi: kemalarni quruqlikdan olib o‘tish! Yog‘langan yog‘ochlar ustida o‘nlab kema bir kechada tepalikdan oshirildi. Ertalab shahar himoyachilari dushman kemalarini qo‘ltiq ichida ko‘rib, hayratda qoldi. 29-may kuni shahar taslim bo‘ldi. Vizantiya imperiyasi tarix sahifasiga aylandi, Mehmed esa Fotih, ya’ni «fath etuvchi» nomini oldi.',
      question: 'Sizningcha, 1453-yilda Konstantinopolni fath etgan sulton kim edi?',
      expectedAnswer: 'Mehmed II (Fotih Sulton Mehmed)',
      keywords: ['mehmed', 'mehmet', 'muhammad', 'fotih', 'fatih'],
      conclusion:
        'Ko‘plab tarixchilar shu voqeani o‘rta asrlarning tugash belgilaridan biri deb hisoblaydi. Shahar Usmonlilar poytaxtiga aylandi, bugun biz uni Istanbul deb bilamiz. Ba’zan tarixni kuch emas, kutilmagan g‘oya hal qiladi.',
      facts: ['1453-yil 29-may — shahar fath etildi', 'Sulton 21 yoshda edi', 'Kemalar quruqlikdan o‘tkazilgan'],
    },
  },
];

export const findTopic = (id) => TOPICS.find((t) => t.id === id);
