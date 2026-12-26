const EVENTS = [
  ['01-14', 1992, 'Vatan himoyachilari kuni', 'O‘zbekiston hududidagi harbiy qismlar respublika tasarrufiga olindi. Milliy armiya tarixi shu qarordan boshlanadi.'],
  ['02-09', 1441, 'Alisher Navoiy tug‘ildi', 'Hirotda turkiy she’riyatning buyuk ustozi, «Xamsa» muallifi dunyoga keldi.'],
  ['02-14', 1483, 'Bobur tug‘ildi', 'Andijonda bo‘lajak shoh va shoir Zahiriddin Muhammad Bobur tavallud topdi.'],
  ['02-18', 1405, 'Amir Temur vafoti', 'Sohibqiron Xitoyga yurish vaqtida O‘trorda vafot etdi. Qabri Samarqanddagi Go‘ri Amir maqbarasida.'],
  ['03-02', 1992, 'O‘zbekiston BMTga a’zo bo‘ldi', 'Yosh mustaqil davlat xalqaro hamjamiyatning teng huquqli a’zosiga aylandi.'],
  ['03-22', 1394, 'Mirzo Ulug‘bek tug‘ildi', 'Sultoniya shahrida bo‘lajak hukmdor va buyuk astronom dunyoga keldi.'],
  ['04-09', 1336, 'Amir Temur tug‘ildi', 'Kesh yaqinidagi Xo‘ja Ilg‘or qishlog‘ida Sohibqiron tavallud topdi.'],
  ['04-12', 1961, 'Inson ilk bor koinotda', 'Yuriy Gagarin «Vostok-1» kemasida Yer atrofini 108 daqiqada aylanib chiqdi.'],
  ['04-21', 1526, 'Panipat jangi', 'Bobur Ibrohim Lo‘diy qo‘shinini yengib, Hindistonda boburiylar saltanatiga asos soldi.'],
  ['04-26', 1966, 'Toshkent zilzilasi', 'Erta tongda kuchli zilzila shaharning katta qismini vayron qildi. Toshkent qisqa vaqtda qayta qurildi.'],
  ['05-09', 1945, 'Xotira va qadrlash kuni', 'Ikkinchi jahon urushi Yevropada yakunlandi. Frontga bir yarim milliondan ortiq o‘zbekistonlik ketgan edi.'],
  ['05-29', 1453, 'Konstantinopol fathi', 'Sulton Mehmed II shaharni fath etdi va ming yillik Vizantiya imperiyasi tugadi.'],
  ['07-02', 1992, 'Davlat gerbi qabul qilindi', 'Gerb markazida qanotlarini yozgan Humo qushi tasvirlangan.'],
  ['07-14', 1789, 'Bastiliya olindi', 'Parijliklar qamoqxona-qal’ani egalladi. Buyuk Fransuz inqilobi avj oldi.'],
  ['07-20', 1402, 'Anqara jangi', 'Amir Temur Usmonli sultoni Boyazid Yildirim qo‘shinini mag‘lub etdi.'],
  ['08-31', 1991, 'Mustaqillik e’lon qilindi', 'Oliy Kengash O‘zbekistonning davlat mustaqilligini e’lon qildi, 1-sentabr bayram deb belgilandi.'],
  ['10-12', 1492, 'Kolumb Amerikaga yetdi', 'Xristofor Kolumb kemalari Bagam orollariga yetib bordi.'],
  ['10-21', 1989, 'O‘zbek tili bayrami', 'O‘zbek tiliga davlat tili maqomi berildi.'],
  ['10-27', 1449, 'Mirzo Ulug‘bek halok bo‘ldi', 'Buyuk astronom fitna qurboni bo‘ldi, ammo uning yulduzlar jadvali saqlanib qoldi.'],
  ['11-18', 1991, 'Davlat bayrog‘i qabul qilindi', 'Moviy, oq va yashil rangli bayroqda yarim oy va o‘n ikki yulduz bor.'],
  ['12-08', 1992, 'Konstitutsiya kuni', 'Mustaqil O‘zbekistonning Asosiy qonuni qabul qilindi.'],
  ['12-10', 1992, 'Davlat madhiyasi tasdiqlandi', 'Mutal Burhonov musiqasi, Abdulla Oripov so‘zi bilan yangragan madhiya rasman qabul qilindi.'],
  ['12-26', 1530, 'Bobur vafoti', 'Boburiylar saltanati asoschisi Agrada vafot etdi. Keyinchalik u o‘zi sevgan Kobul shahriga dafn etilgan.'],
  ['12-29', 1991, 'Mustaqillik referendumi', 'Aholining mutlaq ko‘pchiligi O‘zbekiston mustaqilligini yoqlab ovoz berdi.'],
];

const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
const dayNumber = (md) => {
  const [m, d] = md.split('-').map(Number);
  return Date.UTC(2024, m - 1, d) / 86_400_000;
};

/** Bugungi yoki sanasi eng yaqin voqea. dayKey: YYYY-MM-DD */
export function eventFor(dayKey) {
  const today = dayNumber(dayKey.slice(5));
  const distance = (md) => {
    const diff = Math.abs(dayNumber(md) - today);
    return Math.min(diff, 366 - diff);
  };
  const [md, year, title, text] = EVENTS.reduce((best, e) => (distance(e[0]) < distance(best[0]) ? e : best));
  const [m, d] = md.split('-').map(Number);
  return { isToday: distance(md) === 0, date: `${year}-yil ${d}-${MONTHS[m - 1]}`, year, title, text };
}
