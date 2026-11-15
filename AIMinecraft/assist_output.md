# GCP Production Architecture & Financial Blueprint: ProjectZ (AIMinecraft GCP Version)

## 1. Executive Architecture & Host PC Hardware Spec (GCP)

```text
+-----------------------------------------------------------------------------------+
|                                GCP VPC NETWORKING                                 |
|                                                                                   |
|  +--------------------------------+             +------------------------------+  |
|  |   COGNITIVE INFERENCE HOST     |             |    MINECRAFT SERVER HOST     |  |
|  |      (a3-ultragpu-8g VM)       |             |     (c4-standard-192 VM)     |  |
|  |                                |   Fast VPC  |                              |  |
|  | - 8x NVIDIA H200 (1128GB VRAM) |<----------->| - 192 vCPUs (Intel Xeon)     |  |
|  | - 224 vCPUs, 2952 GB RAM       | (200+ Gbps) | - 768 GB DDR5 RAM            |  |
|  | - Local NVMe SSD RAID-0 (12TB) |             | - Local NVMe SSD RAID-0 (9TB)|  |
|  |   (vLLM / SGLang Engine)       |             |   (Folia + Velocity Engine)  |  |
|  +---------------+----------------+             +--------------+---------------+  |
|                  |                                             |                  |
+------------------+---------------------------------------------+------------------+
                   |                                             |
                   +------> Automated Offsite Backup <-----------+
                              (To gs://projectz-vaults)
```

### 1.1 Local NVMe SSD RAID-0 Setup (Host PC Local Storage)

```bash
#!/usr/bin/env bash
set -euo pipefail

# Assemble all attached GCP Titanium Local NVMe SSDs into a single high-IOPS RAID-0 array
NVME_DEVICES=$(ls /dev/nvme0n* | tr '\n' ' ')
NVME_COUNT=$(ls /dev/nvme0n* | wc -l)

sudo mdadm --create /dev/md0 --level=0 --raid-devices="${NVME_COUNT}" ${NVME_DEVICES}
sudo mkfs.ext4 -F -E lazy_itable_init=0,lazy_journal_init=0,discard /dev/md0
sudo mkdir -p /mnt/local_nvme
sudo mount -o discard,noatime,nodiratime /dev/md0 /mnt/local_nvme

# Create ProjectZ local directories (Worlds, Diaries, RadarMap Tiles, LLM Weights, Telemetry)
sudo mkdir -p /mnt/local_nvme/{minecraft_world,diaries_sqlite,radarmap_tiles,llm_weights,telemetry_logs}
sudo chown -R $USER:$USER /mnt/local_nvme
```

### 1.2 Real-Time Zero-Downtime Backup Guardrail (Systemd + rclone/gcloud)

Because RAID-0 lacks redundancy, we run a background service syncing chunk files, SQLite diaries, and logs to a regional Google Cloud Storage bucket (`gs://projectz-vaults`) every 5 minutes using `rsync` or transactional snapshots.

```ini
# /etc/systemd/system/projectz-backup.service
[Unit]
Description=ProjectZ Local NVMe to GCS Zero-Downtime Sync
After=network-online.target

[Service]
Type=oneshot
ExecStart=/usr/bin/bash -c 'sqlite3 /mnt/local_nvme/diaries_sqlite/projectz.db ".backup /mnt/local_nvme/diaries_sqlite/projectz_snap.db" && gcloud storage rsync -r /mnt/local_nvme/ gs://projectz-vaults/$(hostname)/ --exclude="llm_weights/.*"'
```

```ini
# /etc/systemd/system/projectz-backup.timer
[Unit]
Description=Run ProjectZ Local NVMe Backup Every 5 Minutes

[Timer]
OnBootSec=2min
OnUnitActiveSec=5min
Persistent=true

[Install]
WantedBy=timers.target
```

---

## 2. Latest Qwen LLM & VLM Deployment Stack

We leverage **vLLM** and **SGLang** with chunked pre-fill and prefix caching enabled to optimize multi-turn agent prompt contexts on the `a3-ultragpu-8g` host (8x NVIDIA H200, 1,128 GB total VRAM).

### 2.1 Launching Qwen3-235B-A22B (MoE Cognitive Engine) in FP8 (GPUs 0..5)

```bash
CUDA_VISIBLE_DEVICES=0,1,2,3,4,5 \
python3 -m vllm.entrypoints.openai.api_server \
  --model Qwen/Qwen3-235B-A22B-FP8 \
  --download-dir /mnt/local_nvme/llm_weights \
  --tensor-parallel-size 6 \
  --enable-prefix-caching \
  --enable-chunked-prefill \
  --max-model-len 32768 \
  --max-num-seqs 256 \
  --gpu-memory-utilization 0.92 \
  --port 8000
```

### 2.2 Launching Qwen2.5-VL-72B-Instruct (VLM Vision & Telemetry Analyzer) (GPUs 6..7)

```bash
CUDA_VISIBLE_DEVICES=6,7 \
python3 -m vllm.entrypoints.openai.api_server \
  --model Qwen/Qwen2.5-VL-72B-Instruct \
  --download-dir /mnt/local_nvme/llm_weights \
  --tensor-parallel-size 2 \
  --enable-prefix-caching \
  --max-model-len 16384 \
  --gpu-memory-utilization 0.90 \
  --port 8001
```

### 2.3 Headcount Reconciliation & Essential Progression Roles

- **Mathematical Sum vs. Target Capacity**:
  The theoretical mathematical sum is **196** (`1 + 19 + 52 + 3 + 121`), while the target simulation capacity is **193 active slots**.
- **Reconciliation**:
  The 3 independent Fishing Unit members are drawn dynamically from Division 2 (Base Management) and Division 1 (Resource Gathering) depending on local threat levels and food supply thresholds. Thus, **193 unique physical player entities** populate the server (alongside up to **2,000 human Spectator slots** = **2,193 total capacity**).
- **New Essential Crafting & Technical Roles (6 Players)**:
  To ensure completion of the vanilla-near progression lifecycle, 6 members are allocated to these specialized professions:
  1. **Blacksmith & Armorer (鍛冶・防具職人 — 2 players)**: Automated crafting of high-tier diamond/netherite tools and armor.
  2. **Alchemist & Brewer (醸造師 — 1 player)**: Continuous potion production (Fire Resistance, Healing, Strength) for the Nether, End, and Ancient City squads.
  3. **Enchanter (付与術師 — 1 player)**: Manages the high-level enchanting library, upgrading gear with protection and efficiency.
  4. **Rail Engineer (鉄道敷設技師 — 2 players)**: Plans and constructs the extensive minecart rail lines connecting the main base to mob spawner farms, the Nether Portal, and the Stronghold.

---

## 3. Complete Monthly & Annual Cost Breakdown Table

The table below outlines the continuous, 24/7/365 infrastructure costs across On-Demand and Committed Use Discounts (CUDs) in USD and JPY (converted at $1\text{ USD} = 150\text{ JPY}$).

| Infrastructure Component | Billing Model | Monthly Cost (USD) | Monthly Cost (JPY) | Annual Cost (USD) | Annual Cost (JPY) |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **a3-ultragpu-8g Host**<br>(Cognitive Engine: 8x H200 1128GB VRAM, 224 vCPUs, 2952GB RAM, 12TB Local NVMe) | On-Demand<br>1-Yr CUD (~37% Off)<br>3-Yr CUD (~55% Off) | $63,334.74<br>$39,900.89<br>$28,500.63 | ¥9,500,211<br>¥5,985,134<br>¥4,275,095 | $760,016.88<br>$478,810.68<br>$342,007.56 | ¥114,002,532<br>¥71,821,602<br>¥51,301,134 |
| **c4-standard-192 Host**<br>(Minecraft Engine: 192 vCPUs, 768GB RAM, Local NVMe RAID-0, Folia+Velocity) | On-Demand<br>1-Yr CUD (~37% Off)<br>3-Yr CUD (~55% Off) | $8,832.00<br>$5,564.16<br>$3,974.40 | ¥1,324,800<br>¥834,624<br>¥596,160 | $105,984.00<br>$66,769.92<br>$47,692.80 | ¥15,897,600<br>¥10,015,488<br>¥7,153,920 |
| **GCS, Networking & Egress**<br>(Data Transfer & `gs://projectz-vaults` Guardrail) | Flat Rate | $1,200.00 | ¥180,000 | $14,400.00 | ¥2,160,000 |
| **Total ProjectZ Stack** | **On-Demand**<br>**1-Yr CUD**<br>**3-Yr CUD** | **$73,366.74**<br>**$46,665.05**<br>**$33,675.03** | **¥11,005,011**<br>**¥6,999,758**<br>**¥5,051,255** | **$880,400.88**<br>**$559,980.60**<br>**$404,100.36** | **¥132,060,132**<br>**¥83,997,090**<br>**¥60,615,054** |

---

## 4. Crowdfunding Strategy & Backer Reward Report (ProjectZ × Nanndemoya)

To sustainably offset the premium infrastructure runtime, the project partners with **Nanndemoya** to launch a continuous funding stream.

### Key Cost Metrics
- **Cost Per Day (On-Demand)**: `$2,445.56` (`¥366,834`)
- **Cost Per Hour (On-Demand)**: `$101.90` (`¥15,285`)
- **Cost Per Day (1-Yr CUD)**: `$1,555.50` (`¥233,325`)
- **Cost Per Day (3-Yr CUD)**: `$1,122.50` (`¥168,375`)

### Backer Reward Tiers (100% compliant with Mojang's Commercial Usage Guidelines/EULA)
Since spectators are in Spectator Mode and do not get gameplay advantages, we provide cosmetics, external web-portal customization, and out-of-game rewards:

1. **Iron Spectator (`¥1,500/month`)**
   - Unlocked access to the high-resolution, low-latency live 3D map viewer on the Web Portal.
   - Access to the aggregate daily "Diary Summary" newsletters of your choice.
2. **Gold Sponsor (`¥5,000/month`)**
   - Name a specific AIPlayer! Your username will be appended to the Player ID in the game world (e.g., `AZ-104_YourName`).
   - Highlighted live text updates on the Web Dashboard whenever your sponsored player achieves a milestone (e.g., finding diamonds, defeating a boss).
3. **Diamond Overseer (`¥15,000/month`)**
   - **Spectator VIP Access**: Guaranteed continuous, priority queue slot for the 2,000-player Spectator Server with custom in-game chat tag colors.
   - Embed your custom profile picture or company logo directly on the Web Portal interactive map alongside your sponsored player's real-time coordinate tracker.
4. **Netherite Research Partner (`¥50,000/month`)**
   - Access to raw JSON data export logs containing all 193 AIPlayer action logs, SQLite memories, action-by-action diaries, and game-clear performance metrics.
   - Monthly virtual roundtable with the lead GCP and AI engineers to discuss performance trends, model configurations, and LLM behavioral alignment.

---

## 5. Web Portal Upgrade Code & Machine-Readable JSON Config

```json
{
  "projectz_gcp_spec": {
    "llmPrimaryModel": "Qwen3-235B-A22B (MoE Cognitive Engine in FP8 via vLLM/SGLang)",
    "llmTacticalModel": "Qwen3-235B-A22B (Chunked Pre-fill + Prefix Caching for 193 Agents)",
    "llmVisionModel": "Qwen2.5-VL-72B-Instruct (VLM Vision & Host PC Telemetry Analyzer)",
    "minecraftVersion": "Java Edition Latest + GeyserMC/Floodgate (Bedrock Cross-Play)",
    "serverEngine": "Folia + Velocity Engine on c4-standard-192 (200+ Gbps Fast VPC)",
    "totalCapacity": 2193,
    "aiPlayerCount": 193,
    "humanSpectatorCapacity": 2000,
    "storageType": "Local NVMe SSD RAID-0 (12TB on a3-ultragpu-8g + Local NVMe RAID-0 on c4-standard-192) + 5-min Zero-Downtime Sync to gs://projectz-vaults",
    "costMetrics": {
      "costPerDayOnDemandUsd": 2445.56,
      "costPerDayOnDemandJpy": 366834,
      "costPerHourOnDemandUsd": 101.90,
      "costPerHourOnDemandJpy": 15285
    },
    "budgetSummary": {
      "exchangeRateJpy": 150,
      "monthlyUsdOnDemand": 73366.74,
      "monthlyJpyOnDemand": 11005011,
      "annualUsdOnDemand": 880400.88,
      "annualJpyOnDemand": 132060132,
      "monthlyUsd1YrCud": 46665.05,
      "monthlyJpy1YrCud": 6999758,
      "annualUsd1YrCud": 559980.60,
      "annualJpy1YrCud": 83997090,
      "monthlyUsd3YrCud": 33675.03,
      "monthlyJpy3YrCud": 5051255,
      "annualUsd3YrCud": 404100.36,
      "annualJpy3YrCud": 60615054
    }
  }
}
```
