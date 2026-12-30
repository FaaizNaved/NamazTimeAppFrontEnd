/**
 * Learn Namaz content, following the Hanafi way used by most of the Indian subcontinent.
 * Arabic duas and recordings: Hisn al-Muslim (hisnmuslim.com).
 */
export type Posture = 'stand' | 'takbir' | 'ruku' | 'sajdah' | 'sit';

export type Words = [english: string, urdu: string];

export interface Dua {
  title: Words;
  arabic: string;
  roman: string;
  urdu: string;
  english: string;
  times?: Words;
  audio?: number;
}

export interface NamazStep {
  title: Words;
  posture: Posture;
  english: string;
  urdu: string;
  duas?: Dua[];
  /** A surah recited in this step; it opens in the Quran reader. */
  surah?: number;
}

const TAKBIR: Dua = {
  title: ['Takbir', 'تکبیر'],
  arabic: 'اللَّهُ أَكْبَرُ',
  roman: 'Allahu Akbar',
  urdu: 'اللہ سب سے بڑا ہے۔',
  english: 'Allah is the Greatest.',
};

const SAJDAH: Dua = {
  title: ['Tasbih of Sajdah', 'سجدے کی تسبیح'],
  arabic: 'سُبْحَانَ رَبِّيَ الْأَعْلَى',
  roman: "Subhana Rabbiyal A'la",
  urdu: 'پاک ہے میرا رب جو سب سے بلند ہے۔',
  english: 'Glory be to my Lord, the Most High.',
  times: ['3 times', '3 بار'],
  audio: require('../../assets/audio/namaz/sujood.mp3'),
};

export const NAMAZ_STEPS: NamazStep[] = [
  {
    title: ['Intention (Niyyah)', 'نیت'],
    posture: 'stand',
    english:
      'Be in wudu, wear clean clothes and stand facing the Qibla. In your heart, intend which namaz you are praying, for example "two rakat fard of Fajr". Saying it aloud is not required.',
    urdu: 'باوضو ہو کر پاک کپڑوں میں قبلہ رخ کھڑے ہوں۔ دل میں نیت کریں کہ کون سی نماز پڑھ رہے ہیں، مثلاً فجر کی دو رکعت فرض۔ زبان سے کہنا ضروری نہیں۔',
  },
  {
    title: ['Opening Takbir', 'تکبیرِ تحریمہ'],
    posture: 'takbir',
    english:
      'Say "Allahu Akbar" while raising your hands: men up to the ears, women up to the shoulders. Then fold the right hand over the left: men below the navel, women on the chest.',
    urdu: 'اللہ اکبر کہتے ہوئے ہاتھ اٹھائیں: مرد کانوں تک، عورتیں کندھوں تک۔ پھر دایاں ہاتھ بائیں پر رکھیں: مرد ناف کے نیچے، عورتیں سینے پر۔',
    duas: [TAKBIR],
  },
  {
    title: ['Sana', 'ثنا'],
    posture: 'stand',
    english: 'With hands folded and eyes on the place of sajdah, quietly recite Sana. It is read in the first rakat only.',
    urdu: 'ہاتھ باندھ کر، نظر سجدے کی جگہ پر رکھتے ہوئے، آہستہ ثنا پڑھیں۔ یہ صرف پہلی رکعت میں پڑھی جاتی ہے۔',
    duas: [
      {
        title: ['Sana', 'ثنا'],
        arabic: 'سُبْحَانَكَ اللَّهُمَّ وَبِحَمْدِكَ، وَتَبَارَكَ اسْمُكَ، وَتَعَالَى جَدُّكَ، وَلَا إِلَهَ غَيْرُكَ',
        roman: "Subhanakal-lahumma wa bihamdika, wa tabarakas-muka, wa ta'ala jadduka, wa la ilaha ghayruk",
        urdu: 'اے اللہ! تو پاک ہے اور تیری ہی تعریف ہے، تیرا نام برکت والا ہے، تیری شان بلند ہے اور تیرے سوا کوئی معبود نہیں۔',
        english:
          'Glory and praise be to You, O Allah. Blessed is Your name, exalted is Your majesty, and there is no god but You.',
        audio: require('../../assets/audio/namaz/sana.mp3'),
      },
    ],
  },
  {
    title: ['Surah Al-Fatiha', 'سورۃ الفاتحہ'],
    posture: 'stand',
    english:
      "Recite Ta'awwudh and Bismillah quietly, then Surah Al-Fatiha, and say Ameen quietly at the end. Fatiha is recited in every rakat when praying alone. Behind an imam, Hanafis stay silent and listen.",
    urdu: 'آہستہ تعوذ اور بسم اللہ پڑھیں، پھر سورۃ الفاتحہ پڑھیں اور آخر میں آہستہ آمین کہیں۔ اکیلے نماز میں فاتحہ ہر رکعت میں پڑھی جاتی ہے۔ امام کے پیچھے حنفی مقتدی خاموش رہ کر سنتا ہے۔',
    duas: [
      {
        title: ["Ta'awwudh", 'تعوذ'],
        arabic: 'أَعُوذُ بِاللَّهِ مِنَ الشَّيْطَانِ الرَّجِيمِ',
        roman: "A'udhu billahi minash-shaytanir-rajeem",
        urdu: 'میں اللہ کی پناہ مانگتا ہوں شیطان مردود سے۔',
        english: 'I seek refuge in Allah from Satan, the outcast.',
      },
    ],
    surah: 1,
  },
  {
    title: ['Another surah', 'کوئی اور سورت'],
    posture: 'stand',
    english:
      'Recite any surah you know, or at least three short ayahs. Surah Al-Ikhlas is an easy one to begin with; more are listed under "Short surahs".',
    urdu: 'کوئی بھی سورت پڑھیں جو یاد ہو، یا کم از کم تین چھوٹی آیتیں۔ شروع کے لیے سورۃ الاخلاص آسان ہے، باقی سورتیں "Short surahs" میں ہیں۔',
    surah: 112,
  },
  {
    title: ['Ruku (bowing)', 'رکوع'],
    posture: 'ruku',
    english:
      'Say "Allahu Akbar" and bow. Hold your knees, keep the back flat and look at your feet. Women bow slightly less, enough for the hands to reach the knees.',
    urdu: 'اللہ اکبر کہہ کر رکوع میں جائیں۔ گھٹنے پکڑیں، کمر سیدھی رکھیں اور نظر پاؤں پر ہو۔ عورتیں تھوڑا کم جھکیں، بس اتنا کہ ہاتھ گھٹنوں تک پہنچ جائیں۔',
    duas: [
      {
        title: ['Tasbih of Ruku', 'رکوع کی تسبیح'],
        arabic: 'سُبْحَانَ رَبِّيَ الْعَظِيمِ',
        roman: "Subhana Rabbiyal 'Azeem",
        urdu: 'پاک ہے میرا رب جو بڑی عظمت والا ہے۔',
        english: 'Glory be to my Lord, the Magnificent.',
        times: ['3 times', '3 بار'],
        audio: require('../../assets/audio/namaz/ruku.mp3'),
      },
    ],
  },
  {
    title: ['Standing after Ruku (Qaumah)', 'قومہ (رکوع کے بعد کھڑا ہونا)'],
    posture: 'stand',
    english: 'Rise until you stand completely straight, arms at your sides, and pause for a moment.',
    urdu: 'رکوع سے اٹھ کر بالکل سیدھے کھڑے ہوں، ہاتھ لٹکے رہیں، اور ایک لمحہ ٹھہریں۔',
    duas: [
      {
        title: ['While rising', 'اٹھتے ہوئے'],
        arabic: 'سَمِعَ اللَّهُ لِمَنْ حَمِدَهُ',
        roman: "Sami'Allahu liman hamidah",
        urdu: 'اللہ نے اس کی سن لی جس نے اس کی تعریف کی۔',
        english: 'Allah hears the one who praises Him.',
        audio: require('../../assets/audio/namaz/tasmee.mp3'),
      },
      {
        title: ['Once standing', 'سیدھا کھڑے ہو کر'],
        arabic: 'رَبَّنَا وَلَكَ الْحَمْدُ، حَمْدًا كَثِيرًا طَيِّبًا مُبَارَكًا فِيهِ',
        roman: 'Rabbana wa lakal-hamd, hamdan katheeran tayyiban mubarakan feeh',
        urdu: 'اے ہمارے رب! تیرے ہی لیے تعریف ہے، بہت زیادہ، پاکیزہ اور برکت والی تعریف۔',
        english:
          'Our Lord, all praise is Yours: abundant, pure and blessed praise. ("Rabbana lakal-hamd" alone is enough.)',
        audio: require('../../assets/audio/namaz/tahmeed.mp3'),
      },
    ],
  },
  {
    title: ['First Sajdah', 'پہلا سجدہ'],
    posture: 'sajdah',
    english:
      'Say "Allahu Akbar" and go down: knees first, then hands, nose and forehead. Seven parts touch the ground: forehead with nose, both hands, both knees and the toes of both feet. Men keep the elbows raised; women stay compact and close to the ground.',
    urdu: 'اللہ اکبر کہہ کر سجدے میں جائیں: پہلے گھٹنے، پھر ہاتھ، پھر ناک اور پیشانی۔ سات اعضا زمین پر لگیں: پیشانی مع ناک، دونوں ہاتھ، دونوں گھٹنے اور دونوں پاؤں کی انگلیاں۔ مرد کہنیاں اٹھا کر رکھیں، عورتیں سمٹ کر سجدہ کریں۔',
    duas: [SAJDAH],
  },
  {
    title: ['Sitting between two Sajdahs (Jalsa)', 'جلسہ (دو سجدوں کے درمیان بیٹھنا)'],
    posture: 'sit',
    english: 'Say "Allahu Akbar", sit up straight and pause. This dua is recommended here.',
    urdu: 'اللہ اکبر کہہ کر سیدھے بیٹھیں اور ٹھہریں۔ یہاں یہ دعا پڑھنا بہتر ہے۔',
    duas: [
      {
        title: ['Dua of Jalsa', 'جلسے کی دعا'],
        arabic: 'رَبِّ اغْفِرْ لِي، رَبِّ اغْفِرْ لِي',
        roman: 'Rabbighfir li, Rabbighfir li',
        urdu: 'اے میرے رب! مجھے بخش دے، اے میرے رب! مجھے بخش دے۔',
        english: 'My Lord, forgive me. My Lord, forgive me.',
        audio: require('../../assets/audio/namaz/jalsa.mp3'),
      },
    ],
  },
  {
    title: ['Second Sajdah', 'دوسرا سجدہ'],
    posture: 'sajdah',
    english: 'Say "Allahu Akbar" and make the second sajdah just like the first. One rakat is now complete.',
    urdu: 'اللہ اکبر کہہ کر پہلے سجدے کی طرح دوسرا سجدہ کریں۔ اب ایک رکعت مکمل ہو گئی۔',
    duas: [SAJDAH],
  },
  {
    title: ['Second rakat', 'دوسری رکعت'],
    posture: 'stand',
    english:
      'Say "Allahu Akbar" and stand up. Recite Bismillah, Al-Fatiha and another surah, then ruku and two sajdahs as before. Sana is not repeated. After the second sajdah, stay sitting.',
    urdu: 'اللہ اکبر کہہ کر کھڑے ہوں۔ بسم اللہ، سورۃ الفاتحہ اور کوئی سورت پڑھیں، پھر پہلے کی طرح رکوع اور دو سجدے کریں۔ ثنا دوبارہ نہیں پڑھی جاتی۔ دوسرے سجدے کے بعد بیٹھے رہیں۔',
    duas: [TAKBIR],
  },
  {
    title: ['Tashahhud (At-Tahiyyat)', 'تشہد (التحیات)'],
    posture: 'sit',
    english:
      'Sit with hands on the thighs. Raise the right index finger at "la ilaha" and lower it at "illallah". In a 3 or 4 rakat namaz, stand up after this for the third rakat; in fard namaz the third and fourth rakat have only Al-Fatiha.',
    urdu: 'ہاتھ رانوں پر رکھ کر بیٹھیں۔ "لا الٰہ" پر دائیں ہاتھ کی شہادت کی انگلی اٹھائیں اور "الا اللہ" پر گرا دیں۔ تین یا چار رکعت والی نماز میں اس کے بعد تیسری رکعت کے لیے کھڑے ہوں؛ فرض کی تیسری اور چوتھی رکعت میں صرف سورۃ الفاتحہ پڑھیں۔',
    duas: [
      {
        title: ['At-Tahiyyat', 'التحیات'],
        arabic:
          'التَّحِيَّاتُ لِلَّهِ، وَالصَّلَوَاتُ، وَالطَّيِّبَاتُ، السَّلَامُ عَلَيْكَ أَيُّهَا النَّبِيُّ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ، السَّلَامُ عَلَيْنَا وَعَلَى عِبَادِ اللَّهِ الصَّالِحِينَ، أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ',
        roman:
          "At-tahiyyatu lillahi was-salawatu wat-tayyibat. As-salamu 'alayka ayyuhan-nabiyyu wa rahmatullahi wa barakatuh. As-salamu 'alayna wa 'ala 'ibadillahis-saliheen. Ash-hadu an la ilaha illallah, wa ash-hadu anna Muhammadan 'abduhu wa rasuluh",
        urdu: 'تمام قولی، بدنی اور مالی عبادتیں اللہ کے لیے ہیں۔ اے نبی! آپ پر سلام ہو اور اللہ کی رحمت اور برکتیں۔ ہم پر اور اللہ کے نیک بندوں پر سلام ہو۔ میں گواہی دیتا ہوں کہ اللہ کے سوا کوئی معبود نہیں، اور گواہی دیتا ہوں کہ محمد ﷺ اس کے بندے اور رسول ہیں۔',
        english:
          'All worship by word, body and wealth is for Allah. Peace be upon you, O Prophet, and the mercy of Allah and His blessings. Peace be upon us and upon the righteous servants of Allah. I bear witness that there is no god but Allah, and I bear witness that Muhammad is His servant and messenger.',
        audio: require('../../assets/audio/namaz/tashahhud.mp3'),
      },
    ],
  },
  {
    title: ['Durood Ibrahim', 'درودِ ابراہیمی'],
    posture: 'sit',
    english: 'In the last sitting, after At-Tahiyyat, recite Durood Ibrahim.',
    urdu: 'آخری قعدے میں التحیات کے بعد درود ابراہیم پڑھیں۔',
    duas: [
      {
        title: ['Durood Ibrahim', 'درودِ ابراہیمی'],
        arabic:
          'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ، وَعَلَى آلِ مُحَمَّدٍ، كَمَا صَلَّيْتَ عَلَى إِبْرَاهِيمَ، وَعَلَى آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيدٌ، اللَّهُمَّ بَارِكْ عَلَى مُحَمَّدٍ، وَعَلَى آلِ مُحَمَّدٍ، كَمَا بَارَكْتَ عَلَى إِبْرَاهِيمَ، وَعَلَى آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيدٌ',
        roman:
          "Allahumma salli 'ala Muhammad, wa 'ala ali Muhammad, kama sallayta 'ala Ibraheem, wa 'ala ali Ibraheem, innaka Hameedun Majeed. Allahumma barik 'ala Muhammad, wa 'ala ali Muhammad, kama barakta 'ala Ibraheem, wa 'ala ali Ibraheem, innaka Hameedun Majeed",
        urdu: 'اے اللہ! محمد ﷺ اور آلِ محمد پر رحمت نازل فرما جیسے تو نے ابراہیم اور آلِ ابراہیم پر رحمت نازل فرمائی، بے شک تو تعریف والا بزرگی والا ہے۔ اے اللہ! محمد ﷺ اور آلِ محمد پر برکت نازل فرما جیسے تو نے ابراہیم اور آلِ ابراہیم پر برکت نازل فرمائی، بے شک تو تعریف والا بزرگی والا ہے۔',
        english:
          'O Allah, send Your mercy upon Muhammad and the family of Muhammad, as You sent mercy upon Ibrahim and the family of Ibrahim. You are Praiseworthy, Glorious. O Allah, bless Muhammad and the family of Muhammad, as You blessed Ibrahim and the family of Ibrahim. You are Praiseworthy, Glorious.',
        audio: require('../../assets/audio/namaz/durood.mp3'),
      },
    ],
  },
  {
    title: ['Dua before Salam', 'سلام سے پہلے کی دعا'],
    posture: 'sit',
    english: 'Recite this dua, taught by the Prophet ﷺ to Abu Bakr رضي الله عنه.',
    urdu: 'یہ دعا پڑھیں جو نبی ﷺ نے ابوبکر رضی اللہ عنہ کو سکھائی۔',
    duas: [
      {
        title: ['Dua Masura', 'دعائے ماثورہ'],
        arabic:
          'اللَّهُمَّ إِنِّي ظَلَمْتُ نَفْسِي ظُلْمًا كَثِيرًا، وَلَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ، فَاغْفِرْ لِي مَغْفِرَةً مِنْ عِنْدِكَ وَارْحَمْنِي، إِنَّكَ أَنْتَ الْغَفُورُ الرَّحِيمُ',
        roman:
          "Allahumma inni zalamtu nafsi zulman katheeran, wa la yaghfirudh-dhunuba illa ant, faghfir li maghfiratan min 'indika warhamni, innaka antal-Ghafurur-Raheem",
        urdu: 'اے اللہ! میں نے اپنی جان پر بہت ظلم کیا اور تیرے سوا کوئی گناہوں کو نہیں بخش سکتا، پس اپنی طرف سے مجھے بخش دے اور مجھ پر رحم فرما، بے شک تو ہی بخشنے والا مہربان ہے۔',
        english:
          'O Allah, I have greatly wronged myself, and none forgives sins but You. So grant me forgiveness from Yourself and have mercy on me. You are the Forgiving, the Merciful.',
        audio: require('../../assets/audio/namaz/dua.mp3'),
      },
    ],
  },
  {
    title: ['Salam', 'سلام'],
    posture: 'sit',
    english: 'Turn your face to the right and say the salam, then to the left and say it again. Your namaz is complete.',
    urdu: 'پہلے دائیں طرف منہ پھیر کر سلام کہیں، پھر بائیں طرف۔ آپ کی نماز مکمل ہو گئی۔',
    duas: [
      {
        title: ['Salam', 'سلام'],
        arabic: 'السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ',
        roman: "As-salamu 'alaykum wa rahmatullah",
        urdu: 'تم پر سلامتی ہو اور اللہ کی رحمت۔',
        english: 'Peace be upon you, and the mercy of Allah.',
        times: ['right, then left', 'دائیں، پھر بائیں'],
      },
      {
        title: ['After namaz', 'نماز کے بعد'],
        arabic:
          'أَسْتَغْفِرُ اللَّهَ، اللَّهُمَّ أَنْتَ السَّلَامُ، وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ',
        roman:
          'Astaghfirullah (3 times). Allahumma antas-salam, wa minkas-salam, tabarakta ya dhal-jalali wal-ikram',
        urdu: 'میں اللہ سے بخشش مانگتا ہوں (تین بار)۔ اے اللہ! تو سلامتی والا ہے اور تجھ ہی سے سلامتی ہے، تو برکت والا ہے اے عظمت اور عزت والے۔',
        english:
          'I ask Allah for forgiveness (3 times). O Allah, You are Peace and from You is peace. Blessed are You, O Owner of majesty and honour.',
        audio: require('../../assets/audio/namaz/after.mp3'),
      },
    ],
  },
  {
    title: ['Witr and Dua Qunut', 'وتر اور دعائے قنوت'],
    posture: 'takbir',
    english:
      'Witr is 3 rakat after Isha. In the third rakat, after Al-Fatiha and a surah, raise your hands with "Allahu Akbar", fold them again and recite Qunut, then go to ruku. The first dua is the one usually taught to Hanafis; the second is also from the Sunnah.',
    urdu: 'وتر عشاء کے بعد تین رکعت ہیں۔ تیسری رکعت میں فاتحہ اور سورت کے بعد اللہ اکبر کہہ کر ہاتھ اٹھائیں، دوبارہ باندھیں اور دعائے قنوت پڑھیں، پھر رکوع کریں۔ پہلی دعا وہ ہے جو عام طور پر احناف کو سکھائی جاتی ہے، دوسری بھی سنت سے ثابت ہے۔',
    duas: [
      {
        title: ['Dua Qunut', 'دعائے قنوت'],
        arabic:
          'اللَّهُمَّ إِنَّا نَسْتَعِينُكَ وَنَسْتَغْفِرُكَ وَنُؤْمِنُ بِكَ وَنَتَوَكَّلُ عَلَيْكَ وَنُثْنِي عَلَيْكَ الْخَيْرَ، وَنَشْكُرُكَ وَلَا نَكْفُرُكَ، وَنَخْلَعُ وَنَتْرُكُ مَنْ يَفْجُرُكَ، اللَّهُمَّ إِيَّاكَ نَعْبُدُ وَلَكَ نُصَلِّي وَنَسْجُدُ وَإِلَيْكَ نَسْعَى وَنَحْفِدُ، وَنَرْجُو رَحْمَتَكَ وَنَخْشَى عَذَابَكَ، إِنَّ عَذَابَكَ بِالْكُفَّارِ مُلْحِقٌ',
        roman:
          "Allahumma inna nasta'inuka wa nastaghfiruka wa nu'minu bika wa natawakkalu 'alayka wa nuthni 'alaykal-khayr, wa nashkuruka wa la nakfuruk, wa nakhla'u wa natruku man yafjuruk. Allahumma iyyaka na'budu wa laka nusalli wa nasjudu wa ilayka nas'a wa nahfidu, wa narju rahmataka wa nakhsha 'adhabak, inna 'adhabaka bil-kuffari mulhiq",
        urdu: 'اے اللہ! ہم تجھ سے مدد مانگتے ہیں، تجھ سے بخشش چاہتے ہیں، تجھ پر ایمان لاتے ہیں، تجھ پر بھروسہ کرتے ہیں اور تیری بہترین تعریف کرتے ہیں۔ ہم تیرا شکر کرتے ہیں، ناشکری نہیں کرتے، اور جو تیری نافرمانی کرے اسے چھوڑتے ہیں۔ اے اللہ! ہم تیری ہی عبادت کرتے ہیں، تیرے ہی لیے نماز اور سجدہ کرتے ہیں، تیری ہی طرف دوڑتے ہیں، تیری رحمت کی امید رکھتے ہیں اور تیرے عذاب سے ڈرتے ہیں، بے شک تیرا عذاب کافروں کو پہنچنے والا ہے۔',
        english:
          'O Allah, we seek Your help and Your forgiveness, we believe in You and rely on You, and we praise You with all good. We thank You and are not ungrateful, and we leave the one who disobeys You. O Allah, You alone we worship; to You we pray and prostrate, and towards You we hasten. We hope for Your mercy and fear Your punishment. Your punishment surely reaches the disbelievers.',
      },
      {
        title: ['Another Qunut', 'ایک اور دعائے قنوت'],
        arabic:
          'اللَّهُمَّ اهْدِنِي فِيمَنْ هَدَيْتَ، وَعَافِنِي فِيمَنْ عَافَيْتَ، وَتَوَلَّنِي فِيمَنْ تَوَلَّيْتَ، وَبَارِكْ لِي فِيمَا أَعْطَيْتَ، وَقِنِي شَرَّ مَا قَضَيْتَ، فَإِنَّكَ تَقْضِي وَلَا يُقْضَى عَلَيْكَ، إِنَّهُ لَا يَذِلُّ مَنْ وَالَيْتَ، وَلَا يَعِزُّ مَنْ عَادَيْتَ، تَبَارَكْتَ رَبَّنَا وَتَعَالَيْتَ',
        roman:
          "Allahummah-dini fiman hadayt, wa 'afini fiman 'afayt, wa tawallani fiman tawallayt, wa barik li fima a'tayt, wa qini sharra ma qadayt, fa innaka taqdi wa la yuqda 'alayk, innahu la yadhillu man walayt, wa la ya'izzu man 'adayt, tabarakta Rabbana wa ta'alayt",
        urdu: 'اے اللہ! مجھے ہدایت دے ان کے ساتھ جنہیں تو نے ہدایت دی، مجھے عافیت دے ان کے ساتھ جنہیں تو نے عافیت دی، میرا کارساز بن ان کے ساتھ جن کا تو کارساز بنا، جو تو نے دیا اس میں برکت دے، اور اپنے فیصلے کے شر سے مجھے بچا۔ بے شک تو فیصلہ کرتا ہے اور تیرے خلاف فیصلہ نہیں ہوتا۔ جس کا تو دوست ہو وہ ذلیل نہیں ہوتا، اور جس کا تو دشمن ہو وہ عزت نہیں پاتا۔ اے ہمارے رب! تو برکت والا اور بلند ہے۔',
        english:
          'O Allah, guide me among those You have guided, pardon me among those You have pardoned, befriend me among those You have befriended, bless me in what You have given, and protect me from the evil of what You have decreed. You decree, and none can decree over You. He whom You befriend is never humbled, and he whom You oppose is never honoured. Blessed are You, our Lord, and Exalted.',
        audio: require('../../assets/audio/namaz/qunut.mp3'),
      },
    ],
  },
];

export const WUDU_STEPS: { english: string; urdu: string; fard?: boolean }[] = [
  { english: 'Make the intention and say Bismillah.', urdu: 'نیت کریں اور بسم اللہ پڑھیں۔' },
  { english: 'Wash both hands up to the wrists, 3 times.', urdu: 'دونوں ہاتھ گٹوں تک تین بار دھوئیں۔' },
  { english: 'Rinse the mouth 3 times; use a miswak if you can.', urdu: 'تین بار کلی کریں، ہو سکے تو مسواک کریں۔' },
  { english: 'Draw water into the nose and clean it, 3 times.', urdu: 'تین بار ناک میں پانی ڈال کر صاف کریں۔' },
  { english: 'Wash the whole face 3 times: hairline to chin, ear to ear.', urdu: 'پورا چہرہ تین بار دھوئیں: پیشانی کے بالوں سے ٹھوڑی تک، ایک کان سے دوسرے کان تک۔', fard: true },
  { english: 'Wash both arms including the elbows, 3 times, right arm first.', urdu: 'دونوں بازو کہنیوں سمیت تین بار دھوئیں، پہلے دایاں۔', fard: true },
  { english: 'Wipe the head once with wet hands (at least a quarter of it), then the ears.', urdu: 'گیلے ہاتھوں سے ایک بار سر کا مسح کریں (کم از کم چوتھائی)، پھر کانوں کا۔', fard: true },
  { english: 'Wash both feet including the ankles, 3 times, right foot first.', urdu: 'دونوں پاؤں ٹخنوں سمیت تین بار دھوئیں، پہلے دایاں۔', fard: true },
];

export const RAKATS: { name: Words; parts: Words }[] = [
  { name: ['Fajr', 'فجر'], parts: ['2 Sunnah, 2 Fard', '2 سنت، 2 فرض'] },
  { name: ['Dhuhr', 'ظہر'], parts: ['4 Sunnah, 4 Fard, 2 Sunnah, 2 Nafl', '4 سنت، 4 فرض، 2 سنت، 2 نفل'] },
  { name: ['Asr', 'عصر'], parts: ['4 Sunnah (optional), 4 Fard', '4 سنت (اختیاری)، 4 فرض'] },
  { name: ['Maghrib', 'مغرب'], parts: ['3 Fard, 2 Sunnah, 2 Nafl', '3 فرض، 2 سنت، 2 نفل'] },
  { name: ['Isha', 'عشاء'], parts: ['4 Sunnah (optional), 4 Fard, 2 Sunnah, 2 Nafl, 3 Witr, 2 Nafl', '4 سنت (اختیاری)، 4 فرض، 2 سنت، 2 نفل، 3 وتر، 2 نفل'] },
  { name: ["Jumu'ah", 'جمعہ'], parts: ['4 Sunnah, 2 Fard, 4 Sunnah, 2 Sunnah, 2 Nafl', '4 سنت، 2 فرض، 4 سنت، 2 سنت، 2 نفل'] },
];

export const SHORT_SURAHS = [1, 112, 113, 114, 108, 103, 110, 111, 109, 107, 106, 105];
