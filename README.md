# 🔍 Intelligent Log Classifier

An AI-powered log classification system that automatically categorizes system logs using a **multi-strategy approach** — combining **Regex pattern matching**, **BERT-based ML classification**, and **LLM-powered analysis** (via Groq API) for maximum accuracy and coverage.

---

## 📌 Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Classification Pipeline](#classification-pipeline)
- [Project Structure](#project-structure)
- [Setup & Installation](#setup--installation)
- [Usage](#usage)
- [Classification Strategies](#classification-strategies)
- [Input / Output Format](#input--output-format)
- [Technologies Used](#technologies-used)

---

## Overview

In modern enterprise environments, applications generate massive volumes of log messages from various systems (CRM, Billing, HR, Analytics, etc.). Manually reviewing and categorizing these logs is impractical at scale.

This project automates log classification using a **3-tier intelligent pipeline**:

```
┌─────────────────────────────────────────────────────────────┐
│                    LOG CLASSIFICATION ENGINE                 │
│                                                             │
│   ┌──────────┐     ┌──────────┐     ┌──────────────────┐   │
│   │  REGEX   │ ──▶ │  BERT    │ ──▶ │  LLM (Groq API)  │   │
│   │ (Fast)   │     │ (Smart)  │     │  (Most Capable)  │   │
│   └──────────┘     └──────────┘     └──────────────────┘   │
│                                                             │
│   Cost: Free        Cost: Free       Cost: API-based        │
│   Speed: ⚡⚡⚡       Speed: ⚡⚡        Speed: ⚡              │
└─────────────────────────────────────────────────────────────┘
```

---

## Architecture

The system routes logs through different classifiers based on the **source system**:

```mermaid
flowchart TD
    A["📥 Input: test.csv"] --> B["classify.py"]
    B --> C{"Source == LegacyCRM?"}

    C -- "Yes" --> D["🤖 LLM Processor<br/>Groq API + Llama 3.3"]
    D --> H["Returns: Workflow Error /<br/>Deprecation Warning /<br/>Unclassified"]

    C -- "No" --> E["🔤 Regex Processor<br/>Pattern Matching"]
    E --> F{"Match Found?"}
    F -- "Yes" --> I["Returns: User Action /<br/>System Notification"]
    F -- "No (None)" --> G["🧠 BERT Processor<br/>ML Classification"]
    G --> J{"Confidence ≥ 0.5?"}
    J -- "Yes" --> K["Returns: Predicted Class"]
    J -- "No" --> L["Returns: Unknown"]

    H --> M["📤 Output: output.csv"]
    I --> M
    K --> M
    L --> M

    style A fill:#4CAF50,color:#fff
    style M fill:#2196F3,color:#fff
    style D fill:#FF9800,color:#fff
    style E fill:#9C27B0,color:#fff
    style G fill:#E91E63,color:#fff
```

---

## Classification Pipeline

Here's how a log message flows through the system, step by step:

```
Step 1: Read log entry (source + message) from CSV
            │
            ▼
Step 2: Check source system
            │
            ├── LegacyCRM ──────────────────────────────┐
            │                                           ▼
            │                               Send to Groq LLM API
            │                               (Llama 3.3 - 70B model)
            │                               Classify as:
            │                                 • Workflow Error
            │                                 • Deprecation Warning
            │                                 • Unclassified
            │
            └── Any Other Source ───────────────────────┐
                                                        ▼
                                            Try Regex Patterns
                                            (8 predefined patterns)
                                                        │
                                            ┌───────────┴───────────┐
                                            │                       │
                                        Match Found             No Match
                                            │                       │
                                            ▼                       ▼
                                    Return Label            Try BERT Model
                                    (User Action /          (Sentence Embeddings
                                    System Notification)    + Trained Classifier)
                                                                    │
                                                            ┌───────┴───────┐
                                                            │               │
                                                        Conf ≥ 50%     Conf < 50%
                                                            │               │
                                                            ▼               ▼
                                                    Return Predicted   Return "Unknown"
                                                        Class

Step 3: Write all results to output.csv
```

---

## Project Structure

```
classifying-logs-gen-ai-proj/
│
├── 📄 classify.py              # Main entry point — orchestrates the pipeline
├── 📄 processor_regex.py       # Strategy 1: Regex-based pattern matching
├── 📄 processor_bert.py        # Strategy 2: BERT embeddings + ML classifier
├── 📄 processor_llm.py         # Strategy 3: LLM classification via Groq API
├── 📄 main.py                  # PyCharm default template (not used)
│
├── 📁 models/
│   └── log_classifier.joblib   # Pre-trained sklearn classifier model
│
├── 📁 resources/
│   └── test.csv                # Input log data for classification
│   └── output.csv              # Generated output with predicted labels
│
├── 📁 training/
│   ├── training.ipynb          # Jupyter notebook used to train the BERT classifier
│   └── dataset/
│       └── synthetic_logs.csv  # Training dataset with labeled log samples
│
├── 📁 .venv/                   # Python virtual environment (Python 3.12)
├── 📄 .env                     # Environment variables (Groq API key)
└── 📄 .gitignore               # Files/folders to exclude from Git
```

### File Descriptions

| File | Description |
|------|-------------|
| `classify.py` | **Main script.** Reads the input CSV, routes each log to the correct processor based on its source, and writes results to `output.csv`. |
| `processor_regex.py` | Applies **8 predefined regex patterns** to match known log formats. Returns `"User Action"` or `"System Notification"`, or `None` if no match. |
| `processor_bert.py` | Uses **Sentence-Transformers** (`all-MiniLM-L6-v2`) to generate embeddings, then feeds them to a **pre-trained sklearn classifier**. Returns the predicted class only if confidence ≥ 50%, otherwise `"Unknown"`. |
| `processor_llm.py` | Sends log messages to the **Groq API** (Llama 3.3-70B) with a classification prompt. Used only for `LegacyCRM` logs. Returns `"Workflow Error"`, `"Deprecation Warning"`, or `"Unclassified"`. |
| `models/log_classifier.joblib` | Serialized sklearn model trained on synthetic log data (see `training/`). |
| `training/training.ipynb` | Jupyter notebook that trains the BERT-based classifier on `synthetic_logs.csv` and saves the model. |

---

## Setup & Installation

### Prerequisites

- **Python 3.12+** installed on your system
- **Groq API Key** (free at [console.groq.com](https://console.groq.com))

### Step 1: Clone / Download the Project

```bash
git clone <repository-url>
cd classifying-logs-gen-ai-proj
```

### Step 2: Create a Virtual Environment

```bash
python -m venv .venv
```

### Step 3: Activate the Virtual Environment

**Windows (Command Prompt):**
```bash
.venv\Scripts\activate
```

**Windows (PowerShell):**
```bash
.venv\Scripts\Activate.ps1
```

**macOS / Linux:**
```bash
source .venv/bin/activate
```

### Step 4: Install Dependencies

```bash
pip install pandas python-dotenv groq sentence-transformers joblib scikit-learn numpy
```

### Step 5: Configure Environment Variables

Create a `.env` file in the project root (if not already present):

```env
GROQ_API_KEY=your_groq_api_key_here
```

> ⚠️ **Never commit your `.env` file to Git!** It contains sensitive API keys.

### Step 6: Verify Setup

```bash
python -c "from processor_regex import classify_with_regex; print('✅ Setup OK')"
```

---

## Usage

### Run the Classifier

```bash
python classify.py
```

This will:
1. Read log entries from `resources/test.csv`
2. Classify each log using the appropriate strategy
3. Save results to `resources/output.csv`

### Input CSV Format

The input file (`resources/test.csv`) must have two columns:

| source | log_message |
|--------|-------------|
| ModernCRM | IP 192.168.133.114 blocked due to potential attack |
| BillingSystem | User 12345 logged in. |
| LegacyCRM | Case escalation for ticket ID 7324 failed... |

### Output CSV Format

The output file (`resources/output.csv`) adds a `target_label` column:

| source | log_message | target_label |
|--------|-------------|--------------|
| ModernCRM | IP 192.168.133.114 blocked due to potential attack | Unknown |
| BillingSystem | User 12345 logged in. | User Action |
| LegacyCRM | Case escalation for ticket ID 7324 failed... | Workflow Error |

---

## Classification Strategies

### 1. 🔤 Regex Processor (`processor_regex.py`)

Fast, rule-based matching using 8 predefined patterns:

| Pattern | Category |
|---------|----------|
| `User User\d+ logged (in\|out).` | User Action |
| `Backup (started\|ended) at .*` | System Notification |
| `Backup completed successfully.` | System Notification |
| `System updated to version .*` | System Notification |
| `File .* uploaded successfully by user .*` | System Notification |
| `Disk cleanup completed successfully.` | System Notification |
| `System reboot initiated by user .*` | System Notification |
| `Account with ID .* created by .*` | User Action |

### 2. 🧠 BERT Processor (`processor_bert.py`)

ML-based classification for logs that don't match regex patterns:

```
Log Message ──▶ SentenceTransformer ──▶ 384-dim Embedding ──▶ Sklearn Classifier ──▶ Label
                (all-MiniLM-L6-v2)                            (log_classifier.joblib)
```

- Only returns a prediction if **confidence ≥ 50%**
- Falls back to `"Unknown"` for low-confidence predictions

### 3. 🤖 LLM Processor (`processor_llm.py`)

Used exclusively for **LegacyCRM** logs (which have unstructured, complex messages):

- Uses **Groq API** with **Llama 3.3-70B-Versatile** model
- Classifies into: `Workflow Error`, `Deprecation Warning`, or `Unclassified`
- Requires internet connection and valid API key

---

## Technologies Used

| Technology | Purpose |
|-----------|---------|
| **Python 3.12** | Core programming language |
| **pandas** | CSV reading and data manipulation |
| **sentence-transformers** | Generate text embeddings (all-MiniLM-L6-v2) |
| **scikit-learn** | ML classifier for BERT-based predictions |
| **joblib** | Load/save the trained ML model |
| **Groq API** | LLM inference (Llama 3.3-70B) |
| **python-dotenv** | Load environment variables from `.env` |
| **NumPy** | Array manipulation for embeddings |

---

## License

This project is for educational and research purposes.

---

> Built with ❤️ using Generative AI and Machine Learning
