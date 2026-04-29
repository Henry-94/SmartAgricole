# 🌿 Smart Agriculture — Frontend React

Interface web IoT pour la surveillance et le contrôle à distance de votre système d'irrigation et de sécurité agricole.

---

## Stack technique

| Couche       | Technologie                          |
|-------------|--------------------------------------|
| Framework   | React 18 + Vite                      |
| UI          | React Bootstrap 5 + CSS personnalisé |
| Routing     | React Router DOM v6                  |
| HTTP        | Axios                                |
| Temps réel  | WebSocket natif (via backend FastAPI)|
| Auth        | JWT stocké dans localStorage         |

---

## Structure des fichiers

```
smart-agri-frontend/
├── public/
│   └── logo.svg
├── src/
│   ├── assets/
│   ├── components/
│   │   ├── Sidebar.jsx          ← Navigation latérale + statuts connexion
│   │   ├── TopBar.jsx           ← Barre supérieure (titre page, avatar)
│   │   ├── SensorCard.jsx       ← Carte capteur réutilisable
│   │   ├── Tank.jsx             ← Réservoir animé (niveau eau)
│   │   ├── ChartBars.jsx        ← Graphique barres humidité sol
│   │   ├── ActivityFeed.jsx     ← Fil d'activité récente
│   │   ├── ToggleSwitch.jsx     ← Interrupteur ON/OFF
│   │   └── LoginForm.jsx        ← Formulaire login/register/forgot
│   ├── pages/
│   │   ├── Login.jsx            ← Page d'authentification
│   │   ├── Dashboard.jsx        ← Tableau de bord temps réel
│   │   ├── Irrigation.jsx       ← Contrôle pompes + seuils
│   │   ├── Security.jsx         ← PIR, fil, buzzer, alertes
│   │   ├── History.jsx          ← Historique capteurs/actions/sécurité
│   │   └── Settings.jsx         ← Configuration WiFi ESP32, compte, préfs
│   ├── context/
│   │   └── AuthContext.jsx      ← JWT + login persistant
│   ├── services/
│   │   ├── api.js               ← Axios configuré (baseURL + intercepteur 401)
│   │   └── mqtt.js              ← WebSocket vers backend (données MQTT temps réel)
│   ├── utils/
│   │   └── sensorUtils.js       ← ultrason→%, couleurs, formatage dates
│   ├── App.jsx                  ← Routes protégées + layout
│   ├── main.jsx                 ← Point d'entrée React
│   └── index.css                ← CSS design dark green complet
├── package.json
├── vite.config.js
└── README.md
```

---

## Installation & démarrage

### 1. Cloner et installer les dépendances

```bash
cd smart-agri-frontend
npm install
```

### 2. Variables d'environnement

Créer un fichier `.env` à la racine du frontend :

```env
VITE_API_URL=http://localhost:8000
VITE_WS_URL=ws://localhost:8000/api/ws/ws
```

### 3. Lancer le backend d'abord

```bash
cd smart-agri-backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### 4. Lancer le frontend

```bash
npm run dev
# → http://localhost:5173
```

---

## Flux de données

```
ESP32 (capteurs)
    ↓ MQTT (HiveMQ TLS)
Backend FastAPI (mqtt_service.py)
    ↓ Stockage PostgreSQL + broadcast
WebSocket ws://localhost:8000/api/ws/ws
    ↓ Temps réel
React Frontend
    ├── Dashboard  → affichage données live
    ├── Irrigation → commandes pompes → POST /api/irrigation/command → MQTT → ESP32
    └── Security   → commandes sécurité → POST /api/security/command → MQTT → ESP32
```

---

## Endpoints backend utilisés

| Méthode | Endpoint                     | Usage                              |
|---------|------------------------------|------------------------------------|
| POST    | `/api/auth/login`            | Connexion → retourne JWT           |
| POST    | `/api/auth/register`         | Inscription                        |
| GET     | `/api/sensors/latest`        | Dernières données capteurs         |
| GET     | `/api/sensors/all`           | Toutes les données                 |
| POST    | `/api/irrigation/command`    | Commande pompe A/B via MQTT        |
| POST    | `/api/security/command`      | Commande PIR/buzzer via MQTT       |
| GET     | `/api/history/sensors`       | Historique capteurs                |
| GET     | `/api/history/actions`       | Historique actions irrigation      |
| GET     | `/api/history/security`      | Historique événements sécurité     |
| WS      | `/api/ws/ws`                 | Données temps réel depuis MQTT     |

---

## Format messages MQTT → WebSocket

### Données capteurs (topic: `smartagri/sensors`)
```json
{
  "temp": 26.5,
  "hum": 68.2,
  "soil": 42.0,
  "tank": 72.0
}
```

### Événement sécurité (topic: `smartagri/security`)
```json
{
  "type": "PIR",
  "description": "Mouvement détecté zone nord"
}
```

### Commande vers ESP32 (topic: `smartagri/commands`)
```json
{
  "pump_a": true,
  "pump_b": false,
  "security": true,
  "buzzer": false,
  "mode": "auto"
}
```

---

## Build production

```bash
npm run build
# Les fichiers sont dans dist/
```