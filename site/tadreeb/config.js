/* زبدة للتدريب التعاوني: settings
   apiKey: the Firebase project's «Web API key» (Project settings → General). It is public by design; the database rules protect the data.
   Sign-in must be on: Firebase → Authentication → Sign-in method → Email/Password. */
window.ZBC_CFG = {
  apiKey: 'AIzaSyDYsSBuBBTTM8njQl467Gv7u-CqZjQQSFc',
  db: 'https://train-fb0c3-default-rtdb.firebaseio.com',
  days: 120,
  /* the universities a student can pick (written once, then fixed while subscribed) */
  unis: ['جامعة الملك سعود بن عبدالعزيز', 'جامعة الأمير مساعد بن عبدالعزيز'],
  plans: [
    { id: 'one', n: 1, price: 39, name: 'الاشتراك الفردي', sub: 'كل الأدوات لطالب واحد' },
    { id: 'three', n: 3, price: 30, name: 'عرض الأصدقاء', sub: 'لك ولاثنين من أصحابك' },
    { id: 'five', n: 5, price: 25, name: 'عرض القروب', sub: 'لك ولأربعة من أصحابك', best: true }
  ],
  telegram: 'https://t.me/+TuBMamCaTCg4ZDQ0'
};
