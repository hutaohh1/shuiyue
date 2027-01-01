const caption = (at, speaker, text, voice = "lin", until) => ({at, speaker, text, voice, until});

const story = {
  clips: {
    prelude: {
      length: 12, step: 0, location: "放映室",
      captions: [caption(1.8, "影厅广播", "各位晚上好。今晚最后一场，马上开始。", "broadcast", 6.8),
        caption(8.4, "林穗", "开场前，再看一眼。", "lin", 11.3)]
    },
    opening: {
      length: 10, step: 0, location: "放映室",
      captions: [caption(5.15, "林穗", "怎么只剩一截片头？原片呢？", "lin", 9.5)]
    },
    machine: {
      length: 14, step: 1, location: "放映室",
      captions: [caption(1.05, "林穗", "这儿也没有。", "lin", 3.4),
        caption(7.1, "林穗", "维修单？怎么把三号柜圈起来了？", "lin", 11.5)]
    },
    manager: {
      length: 14, step: 1, location: "值班室",
      captions: [caption(7.35, "值班员", "有人借过钥匙。你拿这把。", "manager"),
        caption(10.7, "林穗", "是谁？"),
        caption(11.85, "值班员", "他手上有蓝墨。", "manager")]
    },
    retrieval: {
      length: 12, step: 2, location: "三号储物柜",
      captions: [caption(2.1, "林穗", "拿出来看看。", "lin", 4.4),
        caption(8.7, "林穗", "回放映室再看。", "lin", 11.4)]
    },
    discovery: {
      length: 15, step: 2, location: "检片台",
      captions: [caption(1.15, "林穗", "有画面。这才是原片。", "lin", 4.6),
        caption(8.8, "门外", "小林？听见了就开下门。", "stranger", 12.1),
        caption(12.45, "林穗", "等等，先看片尾。", "lin", 14.9)]
    },
    archive: {
      length: 12, step: 2, location: "原片片尾",
      captions: [caption(1, "林穗", "这是咱们影厅。那时候还用木椅子。", "lin", 5),
        caption(8.65, "林穗", "那是……另一卷。", "lin", 11.8)]
    },
    public: {
      length: 13, step: 3, location: "影厅",
      captions: [caption(0.25, "林穗", "就放这卷。", "lin", 2.65),
        caption(5.1, "观众席", "这不是咱们这儿吗？", "audience", 7.8)]
    },
    private: {
      length: 10, step: 3, location: "放映室",
      captions: [caption(0.4, "林穗", "先照常放。原片我带走。", "lin", 4.15),
        caption(5.2, "门外", "小林，后门见。", "stranger", 7.4)]
    },
    publicTail: {
      length: 12, step: 3, location: "影厅",
      captions: [caption(0.45, "陌生观众", "七排十二座。那底下还有一卷。", "audience", 5.2),
        caption(7.65, "林穗", "等一下……人呢？", "lin", 11)]
    },
    privateTail: {
      length: 12, step: 3, location: "影院后门",
      captions: [caption(0.35, "林穗", "七排十二座。带原片，一个人来。", "lin", 4.4),
        caption(5.55, "林穗", "还真有人在等。", "lin", 8.1)]
    }
  },
  choices: {
    investigate: {
      title: "原片不在盒里，先从哪儿查？",
      options: [
        {label: "看看放映机", next: "machine", clue: "维修单 · 三号柜", hint: "顺着机座找落下的东西"},
        {label: "去问值班员", next: "manager", clue: "主钥匙 · 蓝色油墨", hint: "问问是谁动过这盒胶片"}
      ]
    },
    decide: {
      title: "要让全场都看见这段片尾吗？",
      options: [
        {label: "放原片，让大家看", next: "public", tail: "publicTail", clue: "陌生观众 · 七排十二座", hint: "银幕会把这段片尾放给全场"},
        {label: "照常放，把原片带走", next: "private", tail: "privateTail", clue: "票根 · 七排十二座", hint: "观众仍看片头，原片留在你这里"}
      ]
    }
  },
  search: {
    machine: {
      title: "维修单上圈了这个柜子。先看哪件东西？",
      options: [
        {label: "旧围巾", x: 28, y: 62, feedback: "围巾下面只有灰。"},
        {label: "没扣紧的铁盒", x: 52, y: 52, found: true, foundNote: "卡扣是新划开的。这卷才是原片。"},
        {label: "挂着的工作服", x: 78, y: 60, feedback: "口袋是空的，铁盒的卡扣上倒有新划痕。"}
      ]
    },
    manager: {
      title: "三号柜打开了，先看哪件东西？",
      options: [
        {label: "旧围巾", x: 28, y: 62, feedback: "围巾上积满灰，没人动过。"},
        {label: "带油墨的铁盒", x: 52, y: 52, found: true, foundNote: "蓝指印还在盒盖上。原片在里面。"},
        {label: "挂着的工作服", x: 78, y: 60, feedback: "口袋是空的。蓝色指印在铁盒上。"}
      ]
    }
  },
  endings: {
    publicTail: {title: "满场见证", text: "观众看见了片尾。有人留下了下一卷的位置。"},
    privateTail: {title: "原片留底", text: "你保住了原片。门外那个人约你独自见面。"}
  }
};
