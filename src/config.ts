export interface SpecialWishItem {
  handle: string;
  accent: "cyan" | "blue" | "purple";
  text: string;
}

export const CONFIG = {
  branding: {
    projectName: "Зимняя темка",
    shortName: "Pol_zoom",
    logoText: "✳",
    tagline: "Запуск новогоднней темки",
    browserTitle: "Темка новогодняя",
    footerText: "CREATED BY Pol_zoom",
  },

  newYear: {
    year: "2027",
    mainTitle: "HAPPY NEW YEAR",
    subtitle: "A NEW YEAR. A NEW BEGINNING.",
    greetingTitle: "С НОВЫМ 2027 ГОДОМ!",

    greetingText: [
      "Привет дорогой чатерс в новом году пусть тебя буквально преследует удача",
      "Пусть смелые задумки перестанут быть заметками в телефоне и превратятся в живые проекты и победы.",
      "Пусть рядом будут самые надёжные люди",
      "Пусть каждый новый день приносит ощущение что всё идёт как по маслу.",
      "Будьте счасливы в новом году!",
    ],

    specialTitle: "ОСОБЫЕ ПОЖЕЛАНИЯ",
    specialWishes: [
      {
        handle: "Jay_TB",
        accent: "cyan",
        text: "От всей души душевно в душу, не болейте братья, обнял всех Увидимся в 2027",
      },
      {
        handle: "SK1FF4IK",
        accent: "blue",
        text: "Родные чаттерсы, всех с наступающим! ❤️ Ваш блудный модер хоть и ушёл в длительный АФК, но о вас не забывает! Желаю всем счастья, здоровья, любви и успехов во всех начинаниях. Старичкам спасибо за прекрасные воспоминания, а новичкам желаю найти своих людей в этом замечательном комьюнити! Вы все красавцы, крепко обнял каждого!",
      },
      {
        handle: "exero",
        accent: "purple",
        text: "Так ну что ребятки с новым годом, год был вообще не вайб, будем ждать и молится что некст год будет полегче, всех люблю (даже скопеля) пасиба за катки в кс, аналитику, стримы, и просто настроение Растите большие, не болейте и не тильтуйте",
      },
      {
        handle: "Lina",
        accent: "purple",
        text: "и помните ребята сначала мажем жопу вазилином а потом мирамистином",
      },
    ] satisfies readonly SpecialWishItem[],

    finalMessage: "Пусть 2027 год станет легче чем прошлые года!",
    signature: "CREATED BY Pol_zoom",

    sequenceInterval: 10500,
    finalDelay: 5500,
  },

  music: {
    title: "NIGHTWALKER",
    artist: "brndoom, .languor",
    file: `${import.meta.env.BASE_URL}sounds/music.mp3`,
    initialVolume: 0.65,
  },

  ui: {
    loadingText: "INITIALIZING EXPERIENCE",
    connectionText: "CONNECTION ESTABLISHED",
    messageLabel: "INCOMING TRANSMISSION",
    statusOnline: "SYSTEM ONLINE",
    startButton: "ПОЛУЧИТЬ ПОЗДРАВЛЕНИЕ",
    skipButton: "ПРОПУСТИТЬ",
    soundOn: "SOUND ON",
    soundOff: "SOUND OFF",
    restartButton: "ПОВТОРИТЬ",
  },

  decoration: {
    topLabel: "DIGITAL WINTER EXPERIENCE",
    sideLabel: "NEW YEAR TRANSMISSION",
    footerLabel: "END OF TRANSMISSION",
    version: "VERSION 2.0.0",
    coordinates: "55°45'00.0\"N",
  },

  effects: {
    matrixEnabled: true,
    snowfallEnabled: true,
    fireworksEnabled: true,
    glitchEnabled: true,
    neonEnabled: true,
    particlesEnabled: true,

    matrixOpacity: 0.42,
    snowAmount: 100,
    particleAmount: 70,
  },

  theme: {
    primary: "#B44AFF",
    secondary: "#038eff",
    accent: "#00E5FF",
    background: "#090511",
    text: "#FFFFFF",
  },
} as const;
