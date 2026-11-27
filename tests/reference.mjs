// 用户提供的答案数据样本 —— 用于校准 data/*.json 的准确度
// 直接保留原始文本（制表符分隔），由 calibrate.mjs 解析比对
// 想补充更多行：按同样格式往下面三个模板字符串里贴即可

export const RAW_BLOCKS = `
火把\t是\t任意工具\t是\t否\t0\t是\t功能方块\t合成、容器战利品、自然生成\tpre-alpha
砂岩\t是\t镐\t否\t是\t0.8～2\t否\t建筑方块、自然方块\t合成、自然生成、烧炼、切石\tBeta 1.2
酿造台\t是\t镐\t是\t否\t0.5\t是\t功能方块\t合成、自然生成\t1.0.0
炼药锅\t是\t镐\t部分\t否\t2\t是\t功能方块、红石方块\t合成、自然生成、方块转化\t1.0.0
附魔台\t是\t镐\t是\t否\t5\t是\t功能方块\t合成\t1.0.0
黏土\t是\t铲子\t否\t是\t0.6\t否\t自然方块\t自然生成、种植生长\tAlpha 1.0.11
草方块\t是\t铲子\t否\t是\t0.6\t否\t自然方块\t自然生成、方块转化\tpre-alpha
红石线\t是\t任意工具\t否\t否\t0\t是\t红石方块\t自然生成、合成\tAlpha 1.0.1
玻璃板\t是\t任意工具\t否\t否\t0.3\t是\t建筑方块\t合成\tBeta 1.8
萤石\t是\t任意工具\t是\t是\t0.3\t是\t建筑方块\t自然生成、交易\tAlpha 1.2.0
玻璃\t是\t任意工具\t否\t是\t0.3\t是\t建筑方块\t合成、自然生成\tpre-alpha
台阶\t部分\t斧头、镐、剪刀\t否\t部分\t0.8～3.5\t部分\t建筑方块\t合成\tpre-alpha
铜栏杆\t是\t镐\t否\t否\t5\t是\t建筑方块\t合成\t1.21.9
铁栏杆\t是\t镐\t否\t否\t5\t是\t建筑方块\t合成\tBeta 1.8
南瓜\t是\t斧头\t否\t是\t1\t部分\t自然方块\t种植生长、自然生成\tAlpha 1.2.0
铁轨\t是\t镐\t否\t否\t0.7\t是\t红石方块\t合成\tpre-alpha
箱子\t是\t斧头\t否\t否\t2.5\t部分\t功能方块、红石方块\t合成、自然生成\tpre-alpha
木桶\t是\t斧头\t否\t是\t2.5\t否\t功能方块、红石方块\t合成\t1.14
制图台\t是\t斧头\t否\t是\t2.5\t否\t功能方块\t合成、自然生成\t1.14
织布机\t是\t斧头\t否\t是\t2.5\t否\t功能方块\t合成、自然生成\t1.14
讲台\t是\t斧头\t否\t否\t2.5\t否\t功能方块\t合成、自然生成\t1.14
竹子\t是\t任意工具\t否\t否\t1\t是\t自然方块\t种植生长、自然生成\t1.14
命令方块\t否\t无\t否\t是\t-1\t否\t红石方块\t无\t1.4.2
铁砧\t是\t镐\t否\t否\t5\t是\t功能方块\t合成、自然生成\t1.4.2
黑曜石\t是\t镐\t否\t是\t50\t否\t建筑方块\t自然生成、方块转化\tpre-alpha
信标\t是\t任意工具\t是\t是\t3\t是\t功能方块\t合成\t1.4.2
哭泣的黑曜石\t是\t镐\t是\t是\t50\t否\t建筑方块\t合成、以物易物、自然生成\t1.16
海绵\t否\t锄头\t否\t是\t0.6\t否\t建筑方块\t自然生成\tpre-alpha
海龟蛋\t是\t任意工具\t否\t否\t0.5\t否\t自然方块\t繁殖、自然生成\t1.13
红石比较器\t是\t任意工具\t否\t否\t0\t是\t红石方块\t合成、自然生成\t1.5
陷阱箱\t是\t斧头\t否\t否\t2.5\t是\t红石方块\t合成\t1.5
探测铁轨\t是\t镐\t否\t否\t0.7\t是\t红石方块\t合成\tBeta 1.5
花盆\t是\t任意工具\t否\t否\t0\t是\t建筑方块\t合成、自然生成\t1.4.2
旗帜\t是\t斧头\t否\t否\t1\t是\t建筑方块\t合成、自然生成\t1.8
钻石矿石\t否\t镐\t否\t是\t3～4.5\t否\t自然方块\t自然生成\tpre-alpha
幽匿块\t是\t锄头\t否\t是\t0.2\t否\t自然方块\t自然生成\t1.19
幽匿尖啸体\t是\t锄头\t否\t否\t3\t否\t自然方块\t自然生成\t1.19
耕地\t部分\t铲子\t否\t否\t0.6\t部分\t自然方块\t方块转化\tpre-alpha
石头\t是\t镐\t否\t是\t1.5\t否\t建筑方块\t自然生成、方块转化、烧炼\tpre-alpha
方解石\t否\t镐\t否\t是\t0.75\t否\t建筑方块\t自然生成\t1.17
地毯\t是\t任意工具\t否\t否\t0.1\t是\t染色方块\t合成、自然生成\t1.6.1
黑石\t否\t镐\t否\t是\t1.5\t否\t建筑方块\t自然生成、以物易物\t1.16
末地传送门框架\t否\t无\t是\t否\t-1\t部分\t建筑方块\t自然生成\t1.0.0
凝灰岩\t否\t镐\t否\t是\t1.5\t否\t建筑方块\t自然生成\t1.17
铁矿石\t否\t镐\t否\t是\t3～4.5\t否\t自然方块\t自然生成\tpre-alpha
红石矿石\t否\t镐\t部分\t是\t3～4.5\t否\t自然方块\t自然生成\tAlpha 1.0.1
南瓜灯\t是\t斧头\t是\t是\t1\t部分\t建筑方块\t合成\tAlpha 1.2.0
红石灯\t是\t任意工具\t部分\t是\t0.3\t部分\t红石方块\t合成\t1.2.1
花岗岩\t是\t镐\t否\t是\t1.5\t否\t建筑方块\t自然生成\t1.8
遮光玻璃\t是\t任意工具\t否\t是\t0.3\t部分\t建筑方块\t合成\t1.17
紫水晶块\t是\t镐\t否\t是\t1.5\t部分\t建筑方块\t合成、自然生成\t1.17
黏液块\t是\t任意工具\t否\t是\t0\t部分\t红石方块\t合成\t1.8
蜂蜜块\t是\t任意工具\t否\t否\t0\t部分\t红石方块\t合成\t1.15
树叶\t是\t锄头、剪刀、剑\t否\t是\t0.2\t部分\t自然方块\t种植生长、自然生成\tpre-alpha
原木\t是\t斧头\t否\t是\t2\t否\t建筑方块、自然方块\t自然生成、种植生长、方块转化\tpre-alpha
木头\t是\t斧头\t否\t是\t2\t否\t建筑方块、自然方块\t合成、种植生长、自然生成\t1.3.1
羊毛\t是\t剪刀\t否\t是\t0.8\t否\t染色方块、红石方块\t生物产出、自然生成、交易\tpre-alpha
红树根\t是\t斧头\t否\t是\t0.7\t部分\t自然方块\t种植生长、自然生成\t1.19
下界疣块\t是\t任意工具\t否\t是\t1\t否\t自然方块\t合成、自然生成\t1.10
发光地衣\t是\t任意工具\t部分\t否\t0\t是\t自然方块\t种植生长、自然生成\t1.17
海泡菜\t是\t任意工具\t部分\t否\t0\t是\t自然方块\t种植生长、自然生成\t1.13
`;

export const RAW_BLOCKS2 = `
草方块\t是\t铲子\t否\t是\t泥土、自身\t0.6↑\t否\t自然方块\t种植生长、生物产出、自然生成\tpre-alpha
花岗岩\t是\t镐\t否\t是\t自身\t1.5\t否\t建筑方块、自然方块\t合成、自然生成、切石、交易\t1.8
石砖\t是\t镐\t否\t是\t自身\t1.5\t否\t建筑方块\t方块掉落、合成、容器战利品、自然生成、烧炼、切石、交易\tBeta 1.8
黑石\t是\t镐\t否\t是\t自身\t1.5\t否\t建筑方块、自然方块\t以物易物、自然生成\t1.16
雕纹书架\t是\t斧头\t否\t是\t自身\t1.5\t否\t功能方块、红石方块\t合成\t1.20
幽匿感测体\t是\t锄头\t是\t否\t自身\t1.5\t是\t红石方块、自然方块\t容器战利品、机制生成、自然生成\t1.17
`;

export const RAW_MOBS = `
僵尸\t20\t敌对\t亡灵\t1.95\tpre-alpha
骷髅\t20\t敌对\t亡灵\t1.99\tpre-alpha
僵尸猪灵\t20\t中立\t亡灵\t1.95\tAlpha 1.2.0
溺尸\t20\t敌对、被动\t亡灵\t1.95\t1.13
骷髅马\t15\t被动\t亡灵、动物\t1.6\t1.6.1
僵尸马\t25\t被动\t亡灵、动物\t1.6\t1.6.1
骆驼\t32\t被动\t动物\t2.375\t1.20
骆驼尸壳\t32\t被动\t亡灵、动物\t2.375\t1.20
牛\t10\t被动\t动物\t1.4\tAlpha 1.0.8
绵羊\t8\t被动\t动物\t1.3\tpre-alpha
村民\t20\t被动\t无\t1.95\t1.0.0
猪\t10\t被动\t动物\t0.9\tpre-alpha
铁傀儡\t100\t中立、被动\t傀儡\t2.7\t1.2.1
蜘蛛\t16\t敌对\t节肢动物\t0.9\tpre-alpha
洞穴蜘蛛\t12\t敌对\t节肢动物\t0.5\t1.0.0
蠹虫\t8\t敌对\t节肢动物\t0.3\tBeta 1.8
末影螨\t8\t敌对\t节肢动物\t0.3\t1.8
恶魂\t10\t敌对\t无\t4.0\tAlpha 1.2.0
猪灵蛮兵\t50\t敌对\t无\t1.95\t1.16.2
羊驼\t15～30\t中立、被动\t动物\t1.87\t1.11
海龟\t30\t被动\t水生、动物\t0.4\t1.13
悦灵\t20\t被动\t无\t0.6\t1.19
`;

export const RAW_ITEMS = `
剪刀\t是\t1\t普通\t工具与实用物品\t工作台\tBeta 1.7
斧\t部分\t1\t普通\t工具与实用物品、战斗物品\t工作台、锻造台\tpre-alpha
锹\t部分\t1\t普通\t工具与实用物品\t工作台、锻造台\tpre-alpha
锄\t部分\t1\t普通\t工具与实用物品\t工作台、锻造台\tpre-alpha
水桶\t是\t1\t普通\t工具与实用物品\t无\tpre-alpha
弓\t是\t1\t普通\t战斗物品\t工作台\tpre-alpha
鞍\t是\t1\t普通\t工具与实用物品\t工作台\tpre-alpha
生物桶\t是\t1\t普通\t工具与实用物品\t无\t1.13
奶桶\t是\t1\t普通\t工具与实用物品、食物与饮料\t无\tAlpha 1.0.8
地图\t是\t64\t普通\t工具与实用物品\t工作台\tBeta 1.6
末影之眼\t是\t64\t普通\t功能性方块、工具与实用物品、材料\t工作台\t1.0.0
蘑菇煲\t是\t1\t普通\t食物与饮料\t工作台\tpre-alpha
发酵蛛眼\t是\t64\t普通\t材料\t工作台\t1.0.0
红石粉\t是\t64\t普通\t红石相关方块、材料\t工作台、熔炉\tAlpha 1.0.1
烟花火箭\t是\t64\t普通\t工具与实用物品、战斗物品\t工作台\t1.4.6
附魔之瓶\t是\t64\t不常见\t材料\t无\t1.2.1
岩浆桶\t是\t1\t普通\t工具与实用物品\t无\tAlpha 1.0.11
光灵箭\t是\t64\t普通\t战斗物品\t工作台\t1.9
`;

// 第二批物品样本（含获得方式/用途/掉落方式三列，正好对应新加的维度）
// 原样保留；重复行（黏土球/纸/黏液球）已去重
export const RAW_ITEMS2 = `
剑\t部分\t1\t普通\t合成、升级、箱子掉落、生物掉落、交易\t近战攻击、伤害、破坏方块耗时、可附魔、燃料、熔炼材料、修理、猪灵、锻造台材料\t战斗物品\t工作台、锻造台\t容器、生物掉落、交易\tpre-alpha
蜜脾\t是\t64\t普通\t收获、生成物品\t告示牌、打蜡、合成材料\t材料\t无\t容器\t1.15
铁锭\t是\t64\t普通\t合成、熔炼、生物掉落、箱子掉落\t合成材料、交易、修理、治疗铁傀儡、信标、锻造台材料\t材料\t工作台、熔炉\t容器、生物掉落\tpre-alpha
红石粉\t是\t64\t普通\t破坏、采矿、自然生成、生物掉落、箱子掉落、合成、熔炼、交易、村民礼物\t酿造材料、合成材料、红石组件、锻造台材料、放置、行为\t红石相关方块、材料\t工作台、熔炉\t容器、生物掉落、交易\tAlpha 1.0.1
青金石\t是\t64\t普通\t采矿、箱子掉落、合成、熔炼、交易、村民礼物\t用于附魔、合成材料、织机材料、染料、锻造台材料\t材料\t工作台、熔炉\t容器、交易\tBeta 1.2
皮革\t是\t64\t普通\t生物掉落、箱子掉落、合成、钓鱼、以物易物、村民礼物\t合成材料、交易、修理\t材料\t工作台\t容器、生物掉落、钓鱼、交易\tAlpha 1.0.8
黏土球\t是\t64\t普通\t采矿、箱子掉落、村民礼物\t合成材料、熔炼材料、交易\t材料\t无\t容器\tAlpha 1.0.11
纸\t是\t64\t普通\t箱子掉落、合成、村民礼物\t合成材料、交易\t材料\t工作台\t容器、交易\tAlpha 1.0.11
黏液球\t是\t64\t普通\t生物掉落、合成、交易\t合成材料、繁殖\t材料\t工作台\t生物掉落、交易\tAlpha 1.0.11
`;

// 第三批：植物类方块 + 鱼/兔子（原文无换行，已按行切开）
// 新增口径：创造模式分类出现「食物与饮品」；行为出现「防御」，且「被动」可与「敌对」并存（兔子）
export const RAW_BLOCKS3 = `
草方块\t是\t铲子\t否\t是\t泥土、自身\t0.6\t否\t自然方块\t种植生长、生物产出、自然生成\tpre-alpha
海草\t是\t剪刀\t否\t否\t自身\t0\t是\t自然方块\t种植生长、生物产出、自然生成\t1.13
树苗\t是\t任意工具\t否\t否\t自身\t0\t是\t自然方块\t方块掉落、容器战利品、自然生成、交易\tpre-alpha
矮草丛\t部分\t剪刀\t否\t否\t小麦种子、自身\t0\t是\t自然方块\t种植生长、容器战利品、自然生成\tBeta 1.6
胡萝卜\t是\t任意工具\t否\t否\t胡萝卜\t0\t是\t食物与饮品\t种植生长、容器战利品、生物产出、自然生成\t1.4.2
杜鹃花丛\t是\t任意工具\t否\t否\t自身\t0\t是\t自然方块\t方块掉落、种植生长、自然生成\t1.17
`;

export const RAW_MOBS2 = `
鱼\t3\t被动\t生物群系\t动物、水生\t0.4\t1.13
河豚\t3\t被动、防御\t生物群系\t动物、水生\t0.7\t1.13
兔子\t3\t被动、敌对\t生物群系、繁殖\t动物\t0.6\t1.8
`;

// 第七批：生物 3 行 —— 生成方式词表扩容（生成结构/转换/闪电/骑乘/增援/方块/主世界）
// 也修正了第 1 批的羊驼（原 15～30 生命值、中立+被动 → 22、中立）
export const RAW_MOBS3 = `
僵尸猪灵\t20\t中立\t生物群系、生成结构、转换、闪电、骑乘、增援、方块\t亡灵\t1.95\tAlpha 1.2.0
羊驼\t22\t中立\t生物群系、繁殖、主世界\t动物\t1.87\t1.11
熊猫\t20\t中立\t生物群系、繁殖\t动物\t1.25\t1.14
`;

// 第四批：1.21.4 新方块 + 闪长岩/蜂巢，重点校准「掉落物/可再生性/完整方块」
export const RAW_BLOCKS4 = `
闪长岩\t是\t镐\t否\t是\t自身\t1.5\t否\t建筑方块、自然方块\t合成、自然生成、切石、交易\t1.8
蜂巢\t是\t斧头\t否\t是\t自身\t0.3\t否\t功能方块、自然方块\t种植生长、自然生成\t1.15
幽匿块\t是\t锄头\t否\t是\t自身\t0.2\t否\t自然方块\t容器战利品、机制生成、自然生成\t1.19
苍白苔藓块\t是\t锄头\t否\t是\t自身\t0.1\t否\t自然方块\t种植生长、生物产出、自然生成、交易\t1.21.4
树脂团\t是\t任意工具\t否\t否\t自身\t0\t是\t原材料\t方块掉落、合成、容器战利品、生物产出\t1.21.4
树脂块\t是\t任意工具\t否\t是\t自身\t0\t否\t自然方块\t合成、自然生成\t1.21.4
`;

// 第五批：30 行方块
// 新增词表：创造模式分类 +「刷怪蛋」「战斗用品」「不在创造物品栏」；掉落物 +「无」「多种掉落物」
export const RAW_BLOCKS5 = `
珊瑚块\t是\t镐\t否\t是\t自身\t1.5\t否\t自然方块\t自然生成、交易、方块转化\t1.13
铁块\t是\t镐\t否\t是\t自身\t5\t否\t建筑方块\t合成、容器战利品\tpre-alpha
木板\t是\t斧头\t否\t是\t自身\t2\t否\t建筑方块\t合成、容器战利品、自然生成\tpre-alpha
工作台\t是\t斧头\t否\t是\t自身\t2.5\t否\t功能方块\t合成、自然生成\tpre-alpha
唱片机\t是\t斧头\t否\t是\t自身\t2\t否\t功能方块、红石方块\t合成\tAlpha 1.0.14
刷怪笼\t否\t镐\t否\t是\t无\t5\t部分\t刷怪蛋\t自然生成\tpre-alpha
火把\t是\t任意工具\t是\t否\t自身\t0\t是\t功能方块\t合成、容器战利品、自然生成\tpre-alpha
TNT\t是\t任意工具\t否\t是\t自身\t0\t否\t战斗用品、红石方块\t考古、合成、容器战利品、生物产出、自然生成\tpre-alpha
红石中继器\t是\t任意工具\t否\t否\t自身\t0\t是\t红石方块\t合成、自然生成\tBeta 1.3
火\t否\t任意工具\t是\t否\t无\t0\t是\t不在创造物品栏\t机制生成、自然生成\tpre-alpha
南瓜灯\t是\t斧头\t是\t是\t自身\t1\t部分\t自然方块\t合成、自然生成\tAlpha 1.2.0
花\t是\t任意工具\t否\t否\t自身\t0\t是\t自然方块、食物与饮品\t合成、种植生长、容器战利品、生物产出、自然生成、交易\tpre-alpha
树苗\t是\t任意工具\t否\t否\t自身\t0\t是\t自然方块\t方块掉落、容器战利品、自然生成、交易\tpre-alpha
蘑菇\t是\t任意工具\t部分\t否\t自身\t0\t是\t自然方块\t方块掉落、种植生长、生物产出、自然生成、交易\tpre-alpha
玻璃\t是\t任意工具\t否\t是\t自身\t0.3\t是\t染色方块\t合成、自然生成、烧炼、交易\tpre-alpha
竹块\t是\t斧头\t否\t是\t自身\t2\t否\t建筑方块\t合成、方块转化\t1.20
音符盒\t是\t斧头\t否\t是\t自身\t0.8\t否\t功能方块、红石方块\t合成、自然生成\tBeta 1.2
干草捆\t是\t锄头\t否\t是\t自身\t0.5\t否\t自然方块\t合成、自然生成\t1.6.1
菌丝体\t是\t铲子\t否\t是\t泥土、自身\t0.6\t否\t自然方块\t种植生长、生物产出、自然生成\t1.0.0
黏土\t是\t铲子\t否\t是\t黏土球、自身\t0.6\t否\t自然方块\t考古、合成、生物产出、自然生成、方块转化\tAlpha 1.0.11
堆肥桶\t是\t斧头\t否\t否\t骨粉、自身\t0.6\t是\t功能方块、红石方块\t合成、自然生成\t1.14
灌木丛\t是\t剪刀\t否\t否\t自身\t0\t是\t自然方块\t种植生长、自然生成\t1.21.5
火把花\t是\t任意工具\t否\t否\t火把花种子、自身\t0\t是\t自然方块\t种植生长、生物产出\t1.20
苍白垂须\t是\t任意工具\t否\t否\t自身\t0\t是\t自然方块\t种植生长、自然生成、交易\t1.21.4
树脂块\t是\t任意工具\t否\t是\t自身\t0\t否\t自然方块\t合成、自然生成\t1.21.4
红砖块\t是\t镐\t否\t是\t自身\t2\t否\t建筑方块\t合成、自然生成\tpre-alpha
红树根\t是\t斧头\t否\t是\t自身\t0.7\t部分\t自然方块\t种植生长、自然生成\t1.19
绊线钩\t是\t任意工具\t否\t否\t自身\t0\t是\t红石方块\t合成、钓鱼、容器战利品、自然生成\t1.3.1
花盆\t是\t任意工具\t否\t否\t多种掉落物\t0\t是\t功能方块\t考古、合成、容器战利品、自然生成、方块转化\t1.4.2
胡萝卜\t是\t任意工具\t否\t否\t胡萝卜\t0\t是\t食物与饮品\t种植生长、容器战利品、生物产出、自然生成\t1.4.2
马铃薯\t是\t任意工具\t否\t否\t毒马铃薯、马铃薯\t0\t是\t食物与饮品\t种植生长、容器战利品、生物产出、自然生成\t1.4.2
`;

// 第六批：物品 2 行（龙息、海龟壳）
export const RAW_ITEMS3 = `
龙息\t是\t64\t不常见\t收获\t酿造材料\t材料\t无\t无\t1.9
海龟壳\t是\t1\t普通\t合成\t海龟壳效果、酿造材料、修理、可附魔、护甲修饰\t战斗物品、材料\t工作台\t无\t1.13
`;

/** 解析一行参考数据（列数因表而异，按给定列名映射） */
export function parseRows(raw, cols, extra) {
  const out = [];
  for (const line of raw.split("\n")) {
    const t = line.trim();
    if (!t) continue;
    const f = t.split("\t").map((x) => x.trim());
    if (f.length < cols.length) continue;
    const row = {};
    cols.forEach((c, i) => { row[c] = f[i]; });
    if (extra) Object.assign(row, extra);
    out.push(row);
  }
  return out;
}

// ============ 批次声明：每批的列定义（calibrate 依此解析，避免列错位）============
// 历史上答案列在扩展：先有 10 列方块 / 6 列生物 / 7 列物品，后面批次加了
// drops（掉落物）、spawn（生成方式）、obtain/usage/itemDrop（获得方式/用途/掉落方式）。
const COLS_BLOCKS_BASE = ["name", "renewable", "tool", "luminance", "fullBlock", "hardness", "transparency", "category", "how", "version"];
const COLS_BLOCKS_DROP = ["name", "renewable", "tool", "luminance", "fullBlock", "drops", "hardness", "transparency", "category", "how", "version"];
const COLS_MOBS_BASE = ["name", "health", "behavior", "category", "height", "version"];
const COLS_MOBS_SPAWN = ["name", "health", "behavior", "spawn", "category", "height", "version"];
const COLS_ITEMS_BASE = ["name", "renewable", "stack", "rarity", "category", "craft", "version"];
const COLS_ITEMS_FULL = ["name", "renewable", "stack", "rarity", "obtain", "usage", "category", "craft", "itemDrop", "version"];

export const BATCHES = [
  { id: "RAW_BLOCKS", table: "blocks", note: "第1批 方块 61 行（无掉落物列）", cols: COLS_BLOCKS_BASE, raw: RAW_BLOCKS },
  { id: "RAW_BLOCKS2", table: "blocks", note: "第2批 方块 6 行（加掉落物列）", cols: COLS_BLOCKS_DROP, raw: RAW_BLOCKS2 },
  { id: "RAW_BLOCKS3", table: "blocks", note: "第3批 植物方块 6 行", cols: COLS_BLOCKS_DROP, raw: RAW_BLOCKS3 },
  { id: "RAW_BLOCKS4", table: "blocks", note: "第4批 1.21.4 方块 6 行", cols: COLS_BLOCKS_DROP, raw: RAW_BLOCKS4 },
  { id: "RAW_BLOCKS5", table: "blocks", note: "第5批 方块 31 行", cols: COLS_BLOCKS_DROP, raw: RAW_BLOCKS5 },
  { id: "RAW_MOBS", table: "mobs", note: "第1批 生物 22 行（无生成方式列）", cols: COLS_MOBS_BASE, raw: RAW_MOBS },
  { id: "RAW_MOBS2", table: "mobs", note: "第3批 鱼/兔子 3 行（加生成方式列）", cols: COLS_MOBS_SPAWN, raw: RAW_MOBS2 },
  { id: "RAW_MOBS3", table: "mobs", note: "第7批 僵尸猪灵/羊驼/熊猫 3 行（生成方式 9 词）", cols: COLS_MOBS_SPAWN, raw: RAW_MOBS3 },
  { id: "RAW_ITEMS", table: "items", note: "第1批 物品 18 行（只有 7 列）", cols: COLS_ITEMS_BASE, raw: RAW_ITEMS },
  { id: "RAW_ITEMS2", table: "items", note: "第2批 物品 9 行（全维度 10 列）", cols: COLS_ITEMS_FULL, raw: RAW_ITEMS2 },
  { id: "RAW_ITEMS3", table: "items", note: "第6批 物品 2 行（全维度 10 列）", cols: COLS_ITEMS_FULL, raw: RAW_ITEMS3 },
];

/** 全部批次按表汇总（供 calibrate / 统计使用） */
export function allRows(table) {
  return BATCHES.filter((b) => b.table === table).flatMap((b) =>
    parseRows(b.raw, b.cols, { batch: b.id })
  );
}
