// Short, shared "Nasıl oynanır?" copy for web and mobile selection screens.
// Describes the existing rules only; scoring logic lives elsewhere and is unchanged.
export type HowKind = "clubs" | "anagram" | "career" | "more_less";
export type HowMode = "solo" | "friends" | "daily";
export interface HowGuide { steps: string[]; example: string }

export const howToPlay: Record<HowMode, Record<HowKind, HowGuide>> = {
  solo: {
    clubs: {
      steps: ["İki kulüp adı görünür.", "İkisinde de oynamış bir futbolcuyu yaz ya da öneriden seç.", "Süre yok; yanlışsa tekrar dene. Pas geçmek serini sıfırlar."],
      example: "Ajax × Inter → Wesley Sneijder",
    },
    anagram: {
      steps: ["Zorluğu seç: 5, 10 veya 20 saniye.", "Karışık harflerdeki futbolcuyu yaz ya da öneriden seç.", "Süre biterse veya pas geçersen serin sıfırlanır."],
      example: "S E S M I → MESSI",
    },
    career: {
      steps: ["İlk iki kulüp açık başlar.", "Bulamazsan sıradaki kulübü aç; her ipucu puanı düşürür.", "Futbolcuyu seç. Az ipucuyla bilmek daha çok puan."],
      example: "Sporting → Man United → Real Madrid → … → Cristiano Ronaldo",
    },
    more_less: {
      steps: ["İki futbolcu ve bir istatistik görünür.", "Sayısı yüksek olanı ya da Eşit'i seç.", "Sayılar cevabından sonra açılır."],
      example: "“Hangisi daha çok gol attı?” → A, B veya Eşit",
    },
  },
  friends: {
    clubs: {
      steps: ["İkiniz de gizlice bir kulüp seçer.", "Kulüpler açılınca ikisinde de oynamış futbolcuyu ilk sen bul.", "Üç turda daha çok tur kazanan maçı alır."],
      example: "Sen Ajax, rakibin Inter → Wesley Sneijder",
    },
    anagram: {
      steps: ["Oda aç, kodu arkadaşına gönder.", "Harfler aynı anda açılır; futbolcuyu çöz.", "Doğru cevabı ilk gönderen kazanır."],
      example: "S E S M I → MESSI",
    },
    career: {
      steps: ["Kulüpler ikinize aynı anda, sırayla açılır.", "Futbolcuyu rakibinden önce seç, tur puanını al.", "300 puana ilk ulaşan maçı kazanır."],
      example: "Sporting → Man United → Real Madrid → … → Cristiano Ronaldo",
    },
    more_less: {
      steps: ["İkiniz hazır olunca aynı soru açılır; 20 saniyeniz var.", "Seçimini kilitle: A, B veya Eşit.", "İlk doğru cevap kazanır. İkiniz de bilemezseniz berabere."],
      example: "“Hangisi daha çok asist yaptı?” → ikiniz de seçin, sonuç birlikte",
    },
  },
  daily: {
    clubs: {
      steps: ["Herkese aynı iki kulüp çıkar.", "Ortak futbolcuyu seç ve cevabını kilitle; tek hakkın var.", "Puanın günlük ve haftalık sıralamaya yazılır."],
      example: "Ajax × Inter → Wesley Sneijder",
    },
    anagram: {
      steps: ["Hazır olunca 20 saniye başlar.", "Futbolcuyu yaz ya da seç, cevabını kilitle.", "Puanın günlük ve haftalık sıralamaya yazılır."],
      example: "S E S M I → MESSI",
    },
    career: {
      steps: ["İlk iki kulüp açık başlar.", "İstersen ipucu aç; her ipucu puanı düşürür.", "Futbolcuyu seç ve cevabını bir kez kilitle."],
      example: "Sporting → Man United → Real Madrid → … → Cristiano Ronaldo",
    },
    more_less: {
      steps: ["Herkese aynı soru çıkar.", "A, B veya Eşit'i seç ve kilitle; tek hakkın var.", "Sayılar ve puanın hemen açılır."],
      example: "“Hangisi daha çok gol attı?” → A, B veya Eşit",
    },
  },
};
