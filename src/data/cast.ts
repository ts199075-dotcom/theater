export interface CastMember {
  id: string;
  name: string;
  roleTitle: string;
  funnyLine: string;
  image: string;
  isDirector?: boolean;
  isPortrait?: boolean;
  accentHex: string;
  badgeText: string;
}

export const CAST_MEMBERS: CastMember[] = [
  {
    id: 'maryam',
    name: 'مريم',
    roleTitle: '',
    funnyLine: 'يا ميززززز',
    image: '/assets/aistudio/image_2da8c27c.png',
    accentHex: '#e2889b',
    badgeText: '',
  },
  {
    id: 'kyrillos',
    name: 'كيرلس',
    roleTitle: '',
    funnyLine: 'مش فاكر',
    image: '/assets/aistudio/image_21c307b8.png',
    accentHex: '#f09e7a',
    badgeText: '',
  },
  {
    id: 'elmiss',
    name: 'الميس',
    roleTitle: '',
    funnyLine: 'انتوا هتجننوني',
    image: '/assets/aistudio/image_f76e70a1.png',
    accentHex: '#6aa6e3',
    badgeText: '',
  },
  {
    id: 'tolba',
    name: 'طلبه',
    roleTitle: '',
    funnyLine: 'متعليش صوتك',
    image: '/assets/aistudio/WhatsApp_Image_2026-12-23_at_12.43.12_AM_b7f14054.jpeg',
    accentHex: '#d9a441',
    badgeText: '',
  },
  {
    id: 'basant',
    name: 'بسنت',
    roleTitle: '',
    funnyLine: '5 اكتوبرررر',
    image: '/assets/aistudio/image_de620547.png',
    accentHex: '#e0535b',
    badgeText: '',
  },
  {
    id: 'mina',
    name: 'مينا',
    roleTitle: '',
    funnyLine: 'عمتي الصفراء',
    image: '/assets/aistudio/image_dbe8e796.png',
    accentHex: '#5ab4c5',
    badgeText: '',
  },
  {
    id: 'souad',
    name: 'سعاد',
    roleTitle: '',
    funnyLine: 'الداده دودي',
    image: '/assets/aistudio/image_e5177595.png',
    accentHex: '#dc6f57',
    badgeText: '',
  },
  {
    id: 'taiseer',
    name: 'تيسير',
    roleTitle: '',
    funnyLine: 'المجاري دايما متيسره',
    image: '/assets/aistudio/image_10b73295.png',
    accentHex: '#4ec0e0',
    badgeText: '',
  },
  {
    id: 'mirna',
    name: 'ميرنا',
    roleTitle: '',
    funnyLine: 'الانسه مامي',
    image: '/assets/aistudio/WhatsApp_Image_2026-12-23_at_1.04.29_AM_ab5f55db.jpeg',
    accentHex: '#6fa8e8',
    badgeText: '',
  },
];

export const DIRECTOR: CastMember = {
  id: 'bassoun',
  name: 'المخرج باصون هاني',
  roleTitle: 'مخرج وصاحب الرؤية الفنية للعرض',
  funnyLine: 'العقل المدبر وراء كل ضحكة، كل بروفة، وكل «عيدوها تاني من الأول يا جماعة!»',
  image: '/assets/aistudio/WhatsApp_Image_2026-12-23_at_12.30.41_AM_b58de97f.jpeg',
  isDirector: true,
  isPortrait: true,
  accentHex: '#d9a441',
  badgeText: 'الإخراج · قيادة العرض',
};

export const FULL_SLIDESHOW: CastMember[] = [...CAST_MEMBERS, DIRECTOR];
