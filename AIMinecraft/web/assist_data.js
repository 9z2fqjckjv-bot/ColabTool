/**
 * assist_data.js - ProjectZ (AIMinecraft GCP Version) Gemini Cloud Assist 本番設計反映済みデータストア
 *
 * GCP上の Gemini Cloud Assist から出力されたアーキテクチャ・スペック・予算表・
 * 人数整合性＆6名の新規専門職・クラウドファンディング4段階サブスクリプションティア・
 * リアルタイムテレメトリWebコンポーネント仕様を完全統合済み。
 *
 * ©︎ ProjectZ Powerd by zuyasi & Nanndemoya
 */

window.PROJECTZ_DATA = {
  meta: {
    projectName: "ProjectZ — AIMinecraft (GCP Version)",
    version: "v2.0 (GCP Gemini Cloud Assist 設計・見積もり完全反映版)",
    lastUpdated: "2026-11-15",
    assistApplied: true,
    copyright: "©︎ ProjectZ Powerd by zuyasi & Nanndemoya（Nanndemoyaは、クラウドファンディング周りの機能のために提携する。）",
    notice: "この計画には、AIの活用が前提になっています。あらかじめご承知おきください。"
  },

  // 1. GCP スペック＆LLM構成（Gemini Cloud Assist 回答値）
  gcpSpec: {
    llmPrimaryModel: "Qwen3-235B-A22B (FP8 MoE Cognitive Engine / vLLM & SGLang)",
    llmTacticalModel: "Qwen3-235B-A22B (Chunked Pre-fill + Prefix Caching 有効化)",
    llmVisionModel: "Qwen2.5-VL-72B-Instruct (VLM Vision & Telemetry Analyzer)",
    minecraftVersion: "Java Edition 最新版 (26.3 / 1.21.x) + GeyserMC & Floodgate (統合版クロスプレイ対応)",
    serverEngine: "Folia + Velocity Engine (200+ Gbps Fast VPC 接続)",
    totalCapacity: 2193,
    aiPlayerCount: 193,
    aiPlayerCountWithFishing: 196,
    humanSpectatorCapacity: 2000,
    storageType: "Local NVMe SSD RAID-0 (12TB on a3-ultragpu-8g + Local NVMe RAID-0 on c4-standard-192) + 5分毎 gs://projectz-vaults ゼロダウンタイム同期",
    operationSchedule: "24時間365日 無停止常時稼働 (エンドロール到達時にゲームクリア集計レポート送信＋永続稼働)",
    architectureAscii: `+-----------------------------------------------------------------------------------+
|                                GCP VPC NETWORKING                                 |
|                                                                                   |
|  +--------------------------------+             +------------------------------+  |
|  |   COGNITIVE INFERENCE HOST     |             |    MINECRAFT SERVER HOST     |  |
|  |      (a3-ultragpu-8g VM)       |             |     (c4-standard-192 VM)     |  |
|  |                                |   Fast VPC  |                              |  |
|  | - 8x NVIDIA H200 (1128GB VRAM) |<----------->| - 192 vCPUs (Intel Xeon)     |  |
|  | - 224 vCPUs, 2952 GB RAM       | (200+ Gbps) | - 768 GB RAM                 |  |
|  | - Local NVMe SSD RAID-0 (12TB) |             | - Local NVMe SSD RAID-0      |  |
|  |   (vLLM / SGLang Engine)       |             |   (Folia + Velocity Engine)  |  |
|  +---------------+----------------+             +--------------+---------------+  |
|                  |                                             |                  |
+------------------+---------------------------------------------+------------------+
                   |                                             |
                   +------> Automated Offsite Backup <-----------+
                              (To gs://projectz-vaults)`,
    machines: [
      {
        role: "Cognitive Inference Host (LLM & VLM 推論・画面分析エンジン)",
        machineType: "a3-ultragpu-8g",
        cpuRam: "224 vCPUs / 2,952 GB RAM",
        gpu: "8x NVIDIA H200 (合計 1,128 GB VRAM)",
        localStorage: "Local NVMe SSD RAID-0 (12 TB) [vLLM / SGLang]",
        monthlyUsdOnDemand: 63334.74,
        monthlyJpyOnDemand: 9500211,
        annualUsdOnDemand: 760016.88,
        annualJpyOnDemand: 114002532,
        monthlyUsdCud: 39900.89,
        monthlyJpyCud: 5985134,
        annualUsdCud: 478810.68,
        annualJpyCud: 71821602,
        monthlyUsd3YrCud: 28500.63,
        monthlyJpy3YrCud: 4275095,
        annualUsd3YrCud: 342007.56,
        annualJpy3YrCud: 51301134
      },
      {
        role: "Minecraft Server Host (2,193名収容 Folia + Velocity + 193 Bot Engine)",
        machineType: "c4-standard-192",
        cpuRam: "192 vCPUs (Intel Xeon) / 768 GB RAM",
        gpu: "なし (Fast VPC 200+ Gbps で H200 ノードと直結)",
        localStorage: "Local NVMe SSD RAID-0 [Folia + Velocity + SQLite日記]",
        monthlyUsdOnDemand: 8832.00,
        monthlyJpyOnDemand: 1324800,
        annualUsdOnDemand: 105984.00,
        annualJpyOnDemand: 15897600,
        monthlyUsdCud: 5564.16,
        monthlyJpyCud: 834624,
        annualUsdCud: 66769.92,
        annualJpyCud: 10015488,
        monthlyUsd3YrCud: 3974.40,
        monthlyJpy3YrCud: 596160,
        annualUsd3YrCud: 47692.80,
        annualJpy3YrCud: 7153920
      },
      {
        role: "GCS, Networking & Egress (Data Transfer & gs://projectz-vaults 5分毎同期)",
        machineType: "Flat Rate (Fast VPC + Cloud Storage Vaults)",
        cpuRam: "200+ Gbps VPC + Systemd/rclone/gcloud Snapshot",
        gpu: "-",
        localStorage: "ローカルNVMe RAID-0 のゼロダウンタイム保護層",
        monthlyUsdOnDemand: 1200.00,
        monthlyJpyOnDemand: 180000,
        annualUsdOnDemand: 14400.00,
        annualJpyOnDemand: 2160000,
        monthlyUsdCud: 1200.00,
        monthlyJpyCud: 180000,
        annualUsdCud: 14400.00,
        annualJpyCud: 2160000,
        monthlyUsd3YrCud: 1200.00,
        monthlyJpy3YrCud: 180000,
        annualUsd3YrCud: 14400.00,
        annualJpy3YrCud: 2160000
      }
    ],
    costMetrics: {
      costPerDayOnDemandUsd: 2445.56,
      costPerDayOnDemandJpy: 366834,
      costPerHourOnDemandUsd: 101.90,
      costPerHourOnDemandJpy: 15285,
      costPerDay1YrCudUsd: 1555.50,
      costPerDay1YrCudJpy: 233325,
      costPerDay3YrCudUsd: 1122.50,
      costPerDay3YrCudJpy: 168375
    },
    budgetSummary: {
      exchangeRateJpy: 150,
      monthlyUsdOnDemand: 73366.74,
      monthlyJpyOnDemand: 11005011,
      annualUsdOnDemand: 880400.88,
      annualJpyOnDemand: 132060132,
      monthlyUsd1YrCud: 46665.05,
      monthlyJpy1YrCud: 6999758,
      annualUsd1YrCud: 559980.60,
      annualJpy1YrCud: 83997090,
      monthlyUsd3YrCud: 33675.03,
      monthlyJpy3YrCud: 5051255,
      annualUsd3YrCud: 404100.36,
      annualJpy3YrCud: 60615054
    }
  },

  // 2. 組織体制データ（指示書準拠 193名 ＋ Gemini Cloud Assist 人数整合性・6名専門職統合）
  organization: [
    {
      divisionId: "director",
      divisionName: "総合管理",
      leaderTitle: "総合管理長 (1名)",
      headcount: 1,
      chunkRule: "全領域統括（本拠地指令室常駐）",
      description: "ProjectZ 全193名のAIPlayerピラミッド組織の頂点。各係長からの報告を集約し、全体戦略の決定、ホストPC・サーバー画面分析レポートの監修、エンドロール到達時の最終レポート送信を担う。",
      squads: [
        {
          squadId: "hq-director",
          squadName: "総合管理本部",
          leaderCount: 1,
          reportedTotal: 1,
          actualBreakdownTotal: 1,
          idPrefix: "AZ-001 (PZ-001)",
          members: [
            { role: "総合管理長", count: 1, ids: "AZ-001", note: "組織最高責任者。各係長へ方針を下達。" }
          ]
        }
      ]
    },
    {
      divisionId: "resource",
      divisionName: "資材収集係",
      leaderTitle: "資材収集係長 (1名)",
      headcount: 19,
      chunkRule: "拠点から原則 5チャンク（80ブロック）以内（ルール14）",
      description: "拠点から5チャンク以内の地上資源（木材・石材・露出している表面鉱物）を計画的に採取し、加工・精錬・在庫管理を行う生産基盤部門。食料閾値に応じ釣りユニットへ動的派遣。",
      squads: [
        {
          squadId: "res-chief",
          squadName: "資材収集係 統括",
          leaderCount: 1,
          reportedTotal: 1,
          actualBreakdownTotal: 1,
          idPrefix: "AZ-002",
          members: [
            { role: "資材収集係長", count: 1, ids: "AZ-002", note: "木こり班・石掘り班・表面鉱物収集班の3班を統括。" }
          ]
        },
        {
          squadId: "lumberjack",
          squadName: "木こり班",
          leaderCount: 1,
          reportedTotal: 7,
          actualBreakdownTotal: 7,
          idPrefix: "AZ-003〜009",
          note: "※班長が在庫管理統括を兼務し、班合計7名に完全整合。",
          members: [
            { role: "木こり班長（在庫統括兼務）", count: 1, ids: "AZ-003", note: "伐採計画と苗木再植林、木材チェスト在庫管理を統括" },
            { role: "木こり（伐採・植林）", count: 3, ids: "AZ-004〜006", note: "5チャンク以内の原木伐採と苗木の植え直し" },
            { role: "木材への変換・在庫管理", count: 3, ids: "AZ-007〜009", note: "原木から板材・棒への加工および木材在庫管理" }
          ]
        },
        {
          squadId: "stone",
          squadName: "石掘り班",
          leaderCount: 1,
          reportedTotal: 5,
          actualBreakdownTotal: 5,
          idPrefix: "AZ-010〜014",
          members: [
            { role: "石掘り班長", count: 1, ids: "AZ-010", note: "5チャンク以内の採石場整備・安全管理" },
            { role: "石ほり", count: 3, ids: "AZ-011〜013", note: "丸石・石材・安山岩等の採掘" },
            { role: "在庫管理", count: 1, ids: "AZ-014", note: "石材チェスト整理と住居整備班への供給" }
          ]
        },
        {
          squadId: "surface-ore",
          squadName: "表面鉱物収集班",
          leaderCount: 1,
          reportedTotal: 6,
          actualBreakdownTotal: 6,
          idPrefix: "AZ-015〜020",
          note: "※表面鉱物とは：地上からその鉱物が埋まったブロックが露出した状態で見えているもの。",
          members: [
            { role: "表面鉱物収集班長", count: 1, ids: "AZ-015", note: "5チャンク以内の露出鉱脈スキャンと採掘指示" },
            { role: "石炭収集", count: 1, ids: "AZ-016", note: "地上露出の石炭鉱石の採掘（松明・精錬燃料用）" },
            { role: "鉄収集", count: 1, ids: "AZ-017", note: "地上露出の鉄鉱石の採掘（初期ツール・防具・バケツ・線路用）" },
            { role: "銅収集", count: 1, ids: "AZ-018", note: "地上露出の銅鉱石の採掘（建築・避雷針・望遠鏡用）" },
            { role: "原石のインゴット化", count: 1, ids: "AZ-019", note: "かまど・溶鉱炉での原石精錬専任" },
            { role: "在庫管理", count: 1, ids: "AZ-020", note: "石炭・鉄・銅インゴットの在庫管理と配給" }
          ]
        }
      ]
    },
    {
      divisionId: "base",
      divisionName: "拠点管理係",
      leaderTitle: "拠点管理係長 (1名)",
      headcount: 52,
      chunkRule: "拠点および周辺領域（ルール7により常時有人を維持、ルール8により複数拠点時は拠点ごとに設置）",
      description: "農場・住居建築・牧場・安全防衛と人員シフト管理を担う生活基盤部門。193名全員が就寝できる大規模宿舎の建設と、Assist補填による鍛冶・醸造・付与・鉄道技師の中核拠点機能を担う。",
      squads: [
        {
          squadId: "base-chief",
          squadName: "拠点管理係 統括",
          leaderCount: 1,
          reportedTotal: 1,
          actualBreakdownTotal: 1,
          idPrefix: "AZ-021",
          members: [
            { role: "拠点管理係長", count: 1, ids: "AZ-021", note: "農場・住居・牧場・安全管理の4班51名を統括" }
          ]
        },
        {
          squadId: "farm",
          squadName: "農場班",
          leaderCount: 1,
          reportedTotal: 13,
          actualBreakdownTotal: 13,
          idPrefix: "AZ-022〜034",
          note: "※作物ごとに種集め・農場整備・植え込み・収穫・在庫管理を全員が担う。",
          members: [
            { role: "農場班長（小麦統括兼務）", count: 1, ids: "AZ-022", note: "灌漑水路設計・骨粉配分・食料在庫統括" },
            { role: "小麦担当", count: 3, ids: "AZ-023〜025", note: "種集め・耕作・収穫・パン加工・家畜繁殖用小麦供給" },
            { role: "人参担当", count: 3, ids: "AZ-026〜028", note: "村交易・豚繁殖・金の人参（暗視ポーション）用" },
            { role: "じゃがいも担当", count: 3, ids: "AZ-029〜031", note: "高効率食料（ベイクドポテト）量産" },
            { role: "かぼちゃ担当", count: 3, ids: "AZ-032〜034", note: "ジャック・オ・ランタン照明・エンダーマン対策頭装備用" }
          ]
        },
        {
          squadId: "housing",
          squadName: "住居整備班（＋鍛冶職人2・醸造師1・付与術師1・鉄道技師2 統合）",
          leaderCount: 1,
          reportedTotal: 12,
          actualBreakdownTotal: 12,
          idPrefix: "AZ-035〜046",
          note: "※全員(193名)が寝泊まりできる規模を確保。Assist設計の必須6専門職（Blacksmith 2, Alchemist 1, Enchanter 1, Rail Engineer 2）が内装・外装整備と統合稼働。",
          members: [
            { role: "住居整備班長", count: 1, ids: "AZ-035", note: "拠点建築工程と資材調達の管理" },
            { role: "プランナー（デザイナー）", count: 1, ids: "AZ-036", note: "193床の大宿舎・倉庫・駅舎・トラップタワーの構造設計" },
            { role: "外装整備（うち2名は Rail Engineer 鉄道敷設技師兼任）", count: 5, ids: "AZ-037〜041", note: "外壁・防壁建設および拠点〜トラップタワー・ネザーゲート・要塞間のトロッコ鉄道網敷設" },
            { role: "内装整備（うち鍛冶・防具職人2名 / 醸造師1名 / 付与術師1名兼任）", count: 5, ids: "AZ-042〜046", note: "193床配置に加え、ダイヤ/ネザライト武具作成(2名)・ポーション醸造(1名)・高レベルエンチャント図書館管理(1名)" }
          ]
        },
        {
          squadId: "ranch",
          squadName: "牧場班",
          leaderCount: 1,
          reportedTotal: 14,
          actualBreakdownTotal: 14,
          idPrefix: "AZ-047〜060",
          note: "※動物の誘導、牧場整備、繁殖作業、個体管理（毛刈りや過剰繁殖時の間引きを含む）を全員が担う。",
          members: [
            { role: "牧場班長", count: 1, ids: "AZ-047", note: "動物ペン区画管理・飼料配分・過剰繁殖時のルール1準拠個体調整" },
            { role: "羊担当", count: 2, ids: "AZ-048〜049", note: "全193名分のベッド用羊毛（毛刈り）と古代都市防音用羊毛の供給" },
            { role: "牛担当", count: 3, ids: "AZ-050〜052", note: "革（本と羽根ペン・エンチャント本棚用）、ステーキ、牛乳の確保" },
            { role: "豚担当", count: 3, ids: "AZ-053〜055", note: "人参による繁殖と焼き豚食料供給" },
            { role: "鶏担当", count: 2, ids: "AZ-056〜057", note: "羽（矢・筆と本「writable_book」用）と卵・鶏肉の確保" },
            { role: "馬担当", count: 3, ids: "AZ-058〜060", note: "高速移動・拠点間連絡用の優良馬の保護・繁殖" }
          ]
        },
        {
          squadId: "security",
          squadName: "安全管理班",
          leaderCount: 1,
          reportedTotal: 12,
          actualBreakdownTotal: 12,
          idPrefix: "AZ-061〜072",
          members: [
            { role: "安全管理班長", count: 1, ids: "AZ-061", note: "拠点防衛網・シフト表（拠点無人化防止ルール7）の統括" },
            { role: "照明整備", count: 3, ids: "AZ-062〜064", note: "住居整備班と共同で拠点内外の湧き潰しを実施" },
            { role: "拠点護衛", count: 3, ids: "AZ-065〜067", note: "敵モブによる拠点破壊や襲撃の撃退" },
            { role: "メンバー管理", count: 3, ids: "AZ-068〜070", note: "「いつ・誰が・どこで・何をするか(5W1H)」と釣りユニット3名の動的出向を管理" },
            { role: "先制攻撃", count: 2, ids: "AZ-071〜072", note: "拠点移動・新拠点建設時の先行安全確認と脅威排除" }
          ]
        }
      ]
    },
    {
      divisionId: "fishing",
      divisionName: "釣り（動的編成ユニット：3名）",
      leaderTitle: "役職なし（3名 / 193名枠内で動的編成）",
      headcount: 3,
      chunkRule: "拠点の周囲 10チャンク（160ブロック）以内",
      description: "Assist設計の Headcount Reconciliation に基づき、周辺の脅威レベルと食料備蓄閾値に応じて第2部門（拠点管理係）および第1部門（資材収集係）から3名が動的に出向して釣りを行うため、サーバー上の物理AIPlayer総数は厳密に193体に保たれます。",
      squads: [
        {
          squadId: "fishing-unit",
          squadName: "釣りユニット（動的ローテーション 3名）",
          leaderCount: 0,
          reportedTotal: 3,
          actualBreakdownTotal: 3,
          idPrefix: "Dynamic (AZ-F01〜F03)",
          note: "※理論合計196名(1+19+52+3+121)をターゲット収容枠193名に完全一致させるため、拠点管理係・資材収集係から食料閾値に応じて3名を動的アサイン。",
          members: [
            { role: "釣り担当（動的アサイン）", count: 3, ids: "AZ-F01〜F03", note: "拠点周囲10チャンク以内で釣りによる食料・エンチャント本確保を実施" }
          ]
        }
      ]
    },
    {
      divisionId: "exploration",
      divisionName: "探索係",
      leaderTitle: "探索係長 (1名)",
      headcount: 121,
      chunkRule: "拠点から原則 10チャンク以内（ネザーはゲートから10チャンク、エンドはポータルから10チャンク以内：ルール15）",
      description: "交易・地下洞窟採掘（22名×3チーム＝66名）・ネザー攻略・エンド攻略・古代都市（ウォーデン）攻略・班間物資連携を担うProjectZ最大の遠征実動部隊。",
      squads: [
        {
          squadId: "exp-chief",
          squadName: "探索係 統括",
          leaderCount: 1,
          reportedTotal: 1,
          actualBreakdownTotal: 1,
          idPrefix: "AZ-073",
          members: [
            { role: "探索係長", count: 1, ids: "AZ-073", note: "全探索班（120名）の装備充足確認・進行管理・帰還命令を統括" }
          ]
        },
        {
          squadId: "trading",
          squadName: "交易班",
          leaderCount: 1,
          reportedTotal: 8,
          actualBreakdownTotal: 8,
          idPrefix: "AZ-074〜081",
          members: [
            { role: "交易班長", count: 1, ids: "AZ-074", note: "エメラルド経済・金インゴット交換レート・交易品目の管理" },
            { role: "村人交易（村探索含む）", count: 3, ids: "AZ-075〜077", note: "村の発見・保護と司書・鍛冶屋との交易" },
            { role: "行商人担当", count: 1, ids: "AZ-078", note: "行商人との希少アイテム取引（非殺生ルール1厳守）" },
            { role: "ピグリン交易", count: 3, ids: "AZ-079〜081", note: "ネザー開通後に金インゴットでエンダーパール等を交換（開通前は別班に加勢）" }
          ]
        },
        {
          squadId: "cave-teams",
          squadName: "洞窟班（22名 × 3チーム ＝ 合計66名）",
          leaderCount: 3,
          reportedTotal: 66,
          actualBreakdownTotal: 66,
          idPrefix: "AZ-082〜147",
          note: "※1チーム22名編成を3チーム展開。ルール6により全員が時計とベッドを常備し夜間は就寝。",
          members: [
            { role: "洞窟班長 (1名×3チーム)", count: 3, ids: "AZ-082, 104, 126", note: "各チームの深層探索ルート・撤退判断・時計による夜間就寝号令" },
            { role: "照明整備 (2名×3チーム)", count: 6, ids: "各チーム2名", note: "洞窟内の松明配置・湧き潰し" },
            { role: "鉱物収集 (3名×3チーム)", count: 9, ids: "各チーム3名", note: "鉄・金・ダイヤモンド・レッドストーン・ラピスラズリ等の採掘" },
            { role: "護衛 (10名×3チーム)", count: 30, ids: "各チーム10名", note: "照明・鉱物班の護衛および敵モブ撃退・ドロップ回収" },
            { role: "トロッコ開通 (3名×3チーム)", count: 9, ids: "各チーム3名", note: "照明済み洞窟の敵を撃退しつつ線路を敷設しトロッコ移動網を開通" },
            { role: "鉱物鍛錬 (3名×3チーム)", count: 9, ids: "各チーム3名", note: "受け取った原石をその場で鍛錬し拠点帰還まで保持" }
          ]
        },
        {
          squadId: "nether",
          squadName: "ネザー班",
          leaderCount: 1,
          reportedTotal: 16,
          actualBreakdownTotal: 16,
          idPrefix: "AZ-148〜163",
          note: "※ネザー開通前に全員でアイテムを揃えてネザーゲートを開通させ、拠点とトロッコで結ぶ（ルール9）。",
          members: [
            { role: "ネザー班長", count: 1, ids: "AZ-148", note: "ゲート開通・ネザー10チャンク圏内の安全回廊と要塞攻略の指揮" },
            { role: "要塞攻略", count: 5, ids: "AZ-149〜153", note: "ネザー要塞の探索・ブレイズロッド確保" },
            { role: "資材集め", count: 5, ids: "AZ-154〜158", note: "ネザー限定の木材・クォーツ・グロウストーン・ネザーウォート採取" },
            { role: "補助", count: 5, ids: "AZ-159〜163", note: "上記の役割を必要に応じて補完" }
          ]
        },
        {
          squadId: "end",
          squadName: "エンド班",
          leaderCount: 1,
          reportedTotal: 16,
          actualBreakdownTotal: 16,
          idPrefix: "AZ-164〜179",
          note: "※開通前に全員でエンドポータル用アイテムを揃えて開通。エンドロール到達でゲームクリア判定＆総合レポート送信。",
          members: [
            { role: "エンド班長", count: 1, ids: "AZ-164", note: "エンドポータル開通・エンダードラゴン討伐作戦の総指揮" },
            { role: "エンド攻略", count: 5, ids: "AZ-165〜169", note: "エンドクリスタル破壊とエンダードラゴン討伐" },
            { role: "資材集め", count: 5, ids: "AZ-170〜174", note: "エンド限定の資材収集" },
            { role: "補助", count: 5, ids: "AZ-175〜179", note: "上記の役割を必要に応じて補完" }
          ]
        },
        {
          squadId: "ancient-city",
          squadName: "古代都市班",
          leaderCount: 1,
          reportedTotal: 11,
          actualBreakdownTotal: 11,
          idPrefix: "AZ-180〜190",
          note: "※ルール6により時計とベッドを常備し夜間は就寝。ウォーデン攻略と古代都市探索を担当。",
          members: [
            { role: "古代都市班長", count: 1, ids: "AZ-180", note: "ディープダーク潜入指揮・静寂維持" },
            { role: "ウォーデン攻略", count: 5, ids: "AZ-181〜185", note: "ウォーデン討伐・ターゲット誘導" },
            { role: "戦闘補助・資材集め", count: 5, ids: "AZ-186〜190", note: "戦闘サポートおよび古代都市チェスト資材回収" }
          ]
        },
        {
          squadId: "mutual-support",
          squadName: "相互補完ユニット",
          leaderCount: 0,
          reportedTotal: 3,
          actualBreakdownTotal: 3,
          idPrefix: "AZ-191〜193",
          members: [
            { role: "相互補完（班間連携・アイテム受け渡し）", count: 3, ids: "AZ-191〜193", note: "行動班同士の交流やアイテムの受け渡しを円滑にする役割" }
          ]
        }
      ]
    }
  ],

  // 3. Gemini Cloud Assist による人数整合性＆必須6専門ロール補填
  supplementedRoles: [
    {
      id: "ASSIST-REC-01",
      title: "Headcount Reconciliation（196名理論値 ➔ 193名物理エンティティ完全整合）",
      category: "Gemini Cloud Assist 人数整合性設計",
      detail: "各部門の理論合計は 196名 (1 + 19 + 52 + 3 + 121) ですが、サーバー上のAIPlayer枠は 193名 です。Assist設計により、独立枠の「釣りユニット(3名)」は周辺の脅威レベルと食料備蓄閾値に応じて第2部門（拠点管理係）および第1部門（資材収集係）から動的に選抜・派遣される仕組みを採用。これによりサーバー上の物理AIPlayerエンティティ数は厳密に 193名（＋人間Spectator 2,000名＝2,193名）に保たれます。"
    },
    {
      id: "ASSIST-ROLE-01",
      title: "Blacksmith & Armorer（鍛冶・防具職人 — 2名配置）",
      category: "New Essential Crafting Role (2 Players)",
      detail: "バニラ環境でのサバイバル進行とルール3（食料・防具・武具の備え）を完遂するため、高ティアのダイヤモンド／ネザライト製ツールおよび防具・盾・剣を自動クラフト・修繕する専任職人2名を配置します。"
    },
    {
      id: "ASSIST-ROLE-02",
      title: "Alchemist & Brewer（醸造師 — 1名配置）",
      category: "New Essential Crafting Role (1 Player)",
      detail: "ネザー班（16名）、エンド班（16名）、古代都市班（11名：ウォーデン戦）の生存率を飛躍的に高めるため、耐火（Fire Resistance）・治癒（Healing）・力（Strength）のポーションを連続生産する醸造師1名を配置します。"
    },
    {
      id: "ASSIST-ROLE-03",
      title: "Enchanter（付与術師 — 1名配置）",
      category: "New Essential Technical Role (1 Player)",
      detail: "高レベルエンチャント図書館（本棚15基）を管理し、探索班・護衛班の武具・防具・ツルハシに「ダメージ軽減（Protection）」や「効率強化（Efficiency）」を付与する付与術師1名を配置します。"
    },
    {
      id: "ASSIST-ROLE-04",
      title: "Rail Engineer（鉄道敷設技師 — 2名配置）",
      category: "New Essential Technical Role (2 Players)",
      detail: "ルール9に基づき、本拠地（メインベース）からモブスポナートラップタワー、ネザーゲート、および要塞（Stronghold / エンドポータル）までを結ぶ広域トロッコ鉄道網を計画・建設する鉄道敷設技師2名を配置します。"
    },
    {
      id: "ASSIST-GUARD-01",
      title: "Real-Time Zero-Downtime Backup Guardrail（5分毎 gs://projectz-vaults 同期）",
      category: "Local NVMe RAID-0 保護機構",
      detail: "ホストPCの Local NVMe SSD RAID-0（12TB）は超高速である一方、単体では冗長性を持たないため、Systemd タイマー＋rclone/gcloud により5分間隔でチャンクファイル・SQLite行動日記・ログをリージョナルGCSバケット (gs://projectz-vaults) へ無停止スナップショット同期します。"
    }
  ],

  // 4. 行動時の15ルール一覧
  rules: [
    { num: 1, title: "非殺生の原則", text: "味方モブと、プレイヤー、中立モブは、過剰繁殖時を除き、殺さないこと。", tag: "倫理・牧場管理" },
    { num: 2, title: "人間プレイヤーの非干渉（Spectator）", text: "人が動かすプレイヤーは、スペクテイターモードを利用し、AIPlayerに干渉しないようにすること。", tag: "2,000名観戦" },
    { num: 3, title: "探索前の万全な備え", text: "備えを蓄えて探索すること（食料、防具、武具）。", tag: "Blacksmith/Alchemist連携" },
    { num: 4, title: "企業型ピラミッド組織の情報伝達", text: "総合管理長 > 各係長 > 各班長 > 班員の順で情報を伝達、共有し、実際の企業のような組織体制にすること。", tag: "階層ガバナンス" },
    { num: 5, title: "全プレイヤー1ベッド常備＆夜間就寝", text: "各プレイヤーが1つのベッドを常備し、夜間に寝ることができるようにすること。", tag: "睡眠・湧き防止" },
    { num: 6, title: "地下班の時計常備＆夜間就寝", text: "洞窟や古代都市班は時計を常備し、夜間になったら、ベッドで眠ること。", tag: "洞窟66名・古代11名" },
    { num: 7, title: "拠点無人化の絶対防止", text: "拠点に誰もいないということがないようにすること。", tag: "常時駐留シフト" },
    { num: 8, title: "複数拠点ごとの拠点管理班設置", text: "複数の拠点を整備する場合、1拠点ごとに、拠点管理班を設置すること。", tag: "多拠点展開" },
    { num: 9, title: "トロッコ鉄道網による全施設連結", text: "複数の拠点を整備する場合や、トラップタワーなどを設置した場合、ネザーゲートやエンドポータルを設置した場合は、それらの施設と拠点をトロッコで結び、円滑な移動ができるようにすること。", tag: "Rail Engineer 2名" },
    { num: 10, title: "バニラ準拠・最小限プラグイン", text: "バニラに近い環境でAIPlayerを行動させるために、MODやプラグイン、アドオン、テクスチャパック、リソースパックなどは必要最小限にすること。", tag: "純粋サバイバル" },
    { num: 11, title: "初回スポーン時の「筆と本」付与＆行動日記Web公開", text: "各プレイヤーの初回スポーン時に、自動で筆と本を付与し、行動日記をつけるようにすること。また、その内容は専用Webページ上で人が見れるようにすること。", tag: "SQLite日記・Web公開" },
    { num: 12, title: "プレイヤー名＋半角英数字ID登録＆IDコマンド利用", text: "各プレイヤーの初回スポーン時に、プレイヤー名と共にID（半角数字、必要に応じて半角英字も使用）を登録し、チャットやコマンド使用時には、IDで利用できるようにすること。", tag: "例: AZ-104_Sponsor" },
    { num: 13, title: "自動縮尺地図の付与＆全AIPlayer位置のWeb/画面共有", text: "各プレイヤーの初回スポーン時に、自動で縮尺が変わる地図を付与し、AIPlayerのプレイ画面と専用Webページから、すべてのAIPlayerの位置を確認できるようにすること。", tag: "3D/2D Live Map" },
    { num: 14, title: "資材収集係の5チャンク行動制限", text: "資材収集係の行動範囲は、拠点から原則5チャンク以内とする。", tag: "5チャンク境界" },
    { num: 15, title: "探索係の10チャンク行動制限", text: "探索係の行動範囲は、拠点から原則10チャンク以内（ただし、ネザーの場合はネザーゲートから10チャンク以内、エンドの場合はエンドポータルから10チャンク以内）とする。", tag: "10チャンク境界" }
  ],

  // 5. 行動日記（筆と本）サンプルデータ
  sampleDiaries: [
    {
      id: "AZ-001",
      name: "Director_Zero",
      division: "総合管理",
      role: "総合管理長",
      coords: "X: 100, Y: 65, Z: 100 (本拠地指令室)",
      updatedAt: "Day 18 - 18:40 (夕刻就寝前)",
      pages: [
        "【筆と本 第18頁 / ID: AZ-001】\na3-ultragpu-8g 上の Qwen3-235B-A22B 推論エンジンより全193名の行動計画を更新。食料備蓄が目標閾値を上回ったため、釣りユニット3名を資材収集係へ復帰させた。",
        "鍛冶職人(AZ-042, AZ-043)と付与術師(AZ-045)がダイヤ防具16セットへの『ダメージ軽減IV』付与を完了。醸造師(AZ-044)の耐火・治癒ポーションと共にネザー班・古代都市班へ配給を承認。",
        "鉄道敷設技師(AZ-040, AZ-041)により、本拠地〜ネザーゲート〜要塞（エンドポータル）間を結ぶ長距離トロッコ幹線の全線開通を確認した。"
      ]
    },
    {
      id: "AZ-104",
      name: "AZ-104_GoldSponsor",
      division: "探索係",
      role: "第2洞窟班 班長 (Gold Sponsor 命名枠サンプル)",
      coords: "X: 210, Y: -54, Z: 155 (拠点南東8チャンク 深層ダイヤモンド鉱脈)",
      updatedAt: "Day 18 - 18:55",
      pages: [
        "【筆と本 第14頁 / ID: AZ-104_GoldSponsor】\n第2洞窟班22名を率いてY=-54層を掘削中。護衛10名がクリーパーとスケルトンを完全制圧し、鉱物収集3名がダイヤモンド原石38個を発見！（Webダッシュボードへマイルストーンハイライト通知送信済）",
        "鉱物鍛錬担当3名が鉄・金原石を現場精錬し、トロッコ開通担当3名が敷設したパワードレール経由で拠点へ輸送。常備している時計が夜を示したため、全員ベッドで就寝する。"
      ]
    },
    {
      id: "AZ-042",
      name: "Blacksmith_Alpha",
      division: "拠点管理係（必須専門職）",
      role: "Blacksmith & Armorer（鍛冶・防具職人）",
      coords: "X: 104, Y: 64, Z: 98 (本拠地 自動鍛冶工房)",
      updatedAt: "Day 18 - 17:30",
      pages: [
        "【筆と本 第11頁 / ID: AZ-042】\n洞窟班からトロッコ便で届いたダイヤモンドとネザー班からのネザライトインゴットを用い、エンド班・古代都市班向けの最高峰防具と剣を自動クラフト完了。",
        "隣のエンチャント図書館にて付与術師(AZ-045)へ装備を引き渡し、醸造師(AZ-044)のポーションと合わせてルール3（出撃前の万全な備え）を100%充足させた。"
      ]
    },
    {
      id: "AZ-164",
      name: "End_Commander",
      division: "探索係",
      role: "エンド班 班長",
      coords: "X: -120, Y: 32, Z: -95 (要塞エンドポータル前駅)",
      updatedAt: "Day 18 - 18:30",
      pages: [
        "【筆と本 第9頁 / ID: AZ-164】\n全員で集めたエンダーアイ12個をフレームにはめ込み、ついにエンドポータルを開通！鉄道敷設技師が本拠地からポータル部屋直前までトロッコ直通線を接続してくれた。",
        "明朝、エンド班16名全員でジ・エンドへ突入し、エンダードラゴンを討伐してエンドロール（ゲームクリア）を達成の上、ユーザーへ総合分析レポートを送信する。"
      ]
    }
  ],

  // 6. クラウドファンディング見返り（リターン）ティア定義（Gemini Cloud Assist 回答：月額サブスクリプションモデル）
  crowdfundingTiers: [
    {
      tierId: "iron-spectator",
      name: "Iron Spectator (アイアン・スペクテイター)",
      priceJpy: 1500,
      billingCycle: "月額 (¥1,500 / month)",
      limit: "無制限",
      badge: "Web 3Dマップ ＆ 日記ダイジェスト",
      perks: [
        "Webポータル上の高解像度・低遅延ライブ 3D/2D マップビューアへのフルアクセス権解放",
        "希望するAIPlayerや班の「行動日記サマリー（Diary Summary）」日次ニュースレター配信",
        "Mojang 商用利用ガイドライン（EULA）100%準拠の純粋観測サポーター枠"
      ],
      valueAnalysis: "毎日193体のAIPlayerが綴る「筆と本」のドラマとワールド開拓の様子を、高解像度ライブマップと日次ダイジェストで手軽に楽しめます。"
    },
    {
      tierId: "gold-sponsor",
      name: "Gold Sponsor (ゴールド・スポンサー)",
      priceJpy: 5000,
      billingCycle: "月額 (¥5,000 / month)",
      limit: "限定 193口（AIPlayer 193名分）",
      badge: "人気No.1・AIPlayer ID命名権",
      perks: [
        "Iron Spectator の全特典",
        "特定のAIPlayer 1名を指名し、ゲーム内Player IDにあなたのユーザー名を結合！（例: `AZ-104_YourName`）",
        "あなたがスポンサーとなったAIPlayerがマイルストーン（ダイヤ発見、ボス討伐、新拠点完成など）を達成するたび、Webダッシュボード上でハイライト速報表示"
      ],
      valueAnalysis: "ルール12のIDシステムと直結し、ゲーム内チャット・コマンド・行動日記・Webマップのすべてに `AZ-104_YourName` が刻まれ、活躍がリアルタイムでハイライトされます。"
    },
    {
      tierId: "diamond-overseer",
      name: "Diamond Overseer (ダイヤモンド・オーバーシアー)",
      priceJpy: 15000,
      billingCycle: "月額 (¥15,000 / month)",
      limit: "優先枠 500口",
      badge: "Spectator VIP優先接続 ＆ マップアイコン掲載",
      perks: [
        "Gold Sponsor の全特典",
        "Spectator VIP Access：2,000名スペクテイターサーバーへの常時・優先キュースロット保証＋カスタムゲーム内チャットタグカラー付与",
        "Webポータルのインタラクティブマップ上、担当AIPlayerのリアルタイム座標トラッカー横にあなたのカスタムプロフィール画像または企業ロゴを直接埋め込み表示"
      ],
      valueAnalysis: "Java版・統合版からいつでも待ち時間ゼロでスペクテイター参入でき、さらにWebマップ上であなたのアイコン・ロゴがAIPlayerと共に24時間365日動き続けます。"
    },
    {
      tierId: "netherite-partner",
      name: "Netherite Research Partner (ネザライト・リサーチパートナー)",
      priceJpy: 50000,
      billingCycle: "月額 (¥50,000 / month)",
      limit: "限定 30口（研究機関・法人・クリエイター向け）",
      badge: "全193体生データJSON ＆ エンジニア定例会",
      perks: [
        "Diamond Overseer の全特典",
        "全193名AIPlayerの行動ログ、SQLiteメモリ、1アクション毎の行動日記、およびゲームクリア（エンドロール到達）パフォーマンス指標を含む生JSONデータエクスポートへのフルアクセス権",
        "リードGCPエンジニア＆AIエンジニアとの月次バーチャルラウンドテーブル（性能トレンド、Qwen3-235B/VLMモデル構成、LLM行動アライメントの討議）参加権"
      ],
      valueAnalysis: "`a3-ultragpu-8g` (8x H200) + `c4-standard-192` 上で稼働する193体マルチエージェント文明の全生データと知見を、AI研究・技術開発・メディア発信に直接活用できます。"
    }
  ],

  // 7. Gemini Cloud Assist から取得した生マークダウン全文
  assistMarkdownRaw: `# GCP Production Architecture & Financial Blueprint: ProjectZ (AIMinecraft GCP Version)

## 1. GCP VPC Networking & Dual-Host Topology
+-----------------------------------------------------------------------------------+
|                                GCP VPC NETWORKING                                 |
|                                                                                   |
|  +--------------------------------+             +------------------------------+  |
|  |   COGNITIVE INFERENCE HOST     |             |    MINECRAFT SERVER HOST     |  |
|  |      (a3-ultragpu-8g VM)       |             |     (c4-standard-192 VM)     |  |
|  |                                |   Fast VPC  |                              |  |
|  | - 8x NVIDIA H200 (1128GB VRAM) |<----------->| - 192 vCPUs (Intel Xeon)     |  |
|  | - 224 vCPUs, 2952 GB RAM       | (200+ Gbps) | - 768 GB RAM                 |  |
|  | - Local NVMe SSD RAID-0 (12TB) |             | - Local NVMe SSD RAID-0      |  |
|  |   (vLLM / SGLang Engine)       |             |   (Folia + Velocity Engine)  |  |
|  +---------------+----------------+             +--------------+---------------+  |
|                  |                                             |                  |
+------------------+---------------------------------------------+------------------+
                   |                                             |
                   +------> Automated Offsite Backup <-----------+
                              (To gs://projectz-vaults)

## 2. Real-Time Zero-Downtime Backup Guardrail (Systemd + rclone/gcloud)
Because RAID-0 lacks redundancy, we run a background service syncing chunk files, SQLite diaries, and logs to a regional Google Cloud Storage bucket (gs://projectz-vaults) every 5 minutes using rsync or transactional snapshots.

## 3. Latest Qwen LLM & VLM Deployment Stack
We leverage vLLM and SGLang with chunked pre-fill and prefix caching enabled to optimize multi-turn agent prompt contexts:
1. Launching Qwen3-235B-A22B (MoE Cognitive Engine) in FP8
2. Launching Qwen2.5-VL-72B-Instruct (VLM Vision & Telemetry Analyzer)

## 4. Headcount Reconciliation & Essential Progression Roles
- Theoretical sum: 196 (1 + 19 + 52 + 3 + 121) -> Target capacity: 193 active physical slots.
- Reconciliation: The 3 independent Fishing Unit members are drawn dynamically from Division 2 (Base Management) and Division 1 (Resource Gathering) depending on local threat levels and food supply thresholds.
- 6 New Essential Crafting & Technical Roles:
  * Blacksmith & Armorer (鍛冶・防具職人 — 2 players)
  * Alchemist & Brewer (醸造師 — 1 player)
  * Enchanter (付与術師 — 1 player)
  * Rail Engineer (鉄道敷設技師 — 2 players)

## 5. Complete Monthly & Annual Cost Breakdown (1 USD = 150 JPY)
- a3-ultragpu-8g Host (Cognitive Engine):
  * On-Demand: $63,334.74/mo (¥9,500,211/mo) | $760,016.88/yr (¥114,002,532/yr)
  * 1-Yr CUD (~37% Off): $39,900.89/mo (¥5,985,134/mo) | $478,810.68/yr (¥71,821,602/yr)
  * 3-Yr CUD (~55% Off): $28,500.63/mo (¥4,275,095/mo) | $342,007.56/yr (¥51,301,134/yr)
- c4-standard-192 Host (Minecraft Engine):
  * On-Demand: $8,832.00/mo (¥1,324,800/mo) | $105,984.00/yr (¥15,897,600/yr)
  * 1-Yr CUD (~37% Off): $5,564.16/mo (¥834,624/mo) | $66,769.92/yr (¥10,015,488/yr)
  * 3-Yr CUD (~55% Off): $3,974.40/mo (¥596,160/mo) | $47,692.80/yr (¥7,153,920/yr)
- GCS, Networking & Egress (Flat Rate):
  * $1,200.00/mo (¥180,000/mo) | $14,400.00/yr (¥2,160,000/yr)
- Total ProjectZ Stack:
  * On-Demand: $73,366.74/mo (¥11,005,011/mo) | $880,400.88/yr (¥132,060,132/yr)
  * 1-Yr CUD: $46,665.05/mo (¥6,999,758/mo) | $559,980.60/yr (¥83,997,090/yr)
  * 3-Yr CUD: $33,675.03/mo (¥5,051,255/mo) | $404,100.36/yr (¥60,615,054/yr)
  * Cost Per Day (On-Demand): $2,445.56 (¥366,834) | Cost Per Hour: $101.90 (¥15,285)

## 6. Crowdfunding Backer Reward Tiers (ProjectZ × Nanndemoya)
- Iron Spectator (¥1,500/month)
- Gold Sponsor (¥5,000/month)
- Diamond Overseer (¥15,000/month)
- Netherite Research Partner (¥50,000/month)`
};
