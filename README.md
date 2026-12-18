# MR2K Inventory Management — Product & Inventory Management System

A complete **Product & Inventory Management** solution built with **React.js** (`react-web/`) and **React Native CLI** (`react-native/`). Both applications share a clean REST service layer powered by Axios and a client-side mock API adapter with persistent local storage (`localStorage` on web, `AsyncStorage` on mobile), requiring zero external backend setup.

---

## Repository Structure

```text
MR2K/
├── REQUIREMENTS.md              # Original assessment specification
├── PLAN.md                      # Step-by-step implementation plan
├── CHECKLIST_REACT_WEB.md       # React.js web implementation checklist
├── CHECKLIST_REACT_NATIVE.md    # React Native mobile implementation checklist
├── README.md                    # Setup, API docs, and architecture overview
├── react-web/                   # React.js + Vite web application
└── react-native/                # React Native (Expo) mobile application
```

---

## Prerequisites

- **Node.js** v18+ (tested with v22.13.1)
- **npm** v9+ (tested with v11.6.2)
- **For Mobile (`react-native/`):**
  - **Android Studio** (Android SDK + Android Emulator), **or**
  - **Xcode** (iOS Simulator, macOS only), **or**
  - A physical Android device with **USB Debugging** enabled.

---

## 1. React.js Web Application Setup (`react-web/`)

### Install & Run Development Server

```bash
cd react-web
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

### Production Build & Preview

```bash
cd react-web
npm run build
npm run preview
```

### Demo Login Credentials
- **Email:** `manager@inventorypro.com`
- **Password:** `admin123`

*(Pre-filled on the `/login` screen for quick testing.)*

### Web Highlights
- **Dashboard:** KPI cards (Total Products, Categories, Inventory Items, Low Stock), Recent Products, and Low Stock Summary.
- **Products:** Search by name/SKU (`800ms` debounce), category filter, pagination (limit `30` per page), View Details, Add/Edit with **frontend-first photo upload** (staged in browser via `FileReader` and saved on submit), and Delete confirmation modal.
- **Categories:** Search (`800ms` debounce), pagination (limit `30`), Add/Edit modal, Delete confirmation.
- **Inventory:** KPI strip, search product by name or SKU (`800ms` debounce), live projected stock preview, Add/Reduce stock (prevents negative stock), Low Stock Alerts with one-click Restock, and searchable/paginated Stock Movement History.
- **Responsive & Dark Mode:** Collapsible mobile/tablet sidebar and persistent Light/Dark theme toggle.

---

## 2. React Native Mobile Application Setup (`react-native/`)

### Install Dependencies

```bash
cd react-native
npm install
```

### Start Metro Bundler

```bash
cd react-native
npm start
```

### Running on Android Phone via USB (Recommended)

1. Enable **Developer options → USB debugging** on your Android phone and connect it via USB (tap **Allow** on the phone prompt).
2. Verify your device is detected:
   ```bash
   adb devices
   ```
3. Start Metro in **Terminal 1**:
   ```bash
   cd react-native
   npm start
   ```
4. Build and install the APK onto your phone in **Terminal 2**:
   ```bash
   cd react-native
   npm run android
   ```
5. *(If the phone shows "Unable to load script")* forward Metro over USB and reload:
   ```bash
   adb reverse tcp:8081 tcp:8081
   ```

### Running on Android Emulator / iOS

- **Android Emulator:** Start an AVD in Android Studio, then run `npm run android`.
- **iOS Simulator (macOS):**
  ```bash
  cd ios && pod install && cd ..
  npm run ios
  ```
- **Verify JS Bundle (without launching emulator):**
  ```bash
  npx react-native bundle --platform android --dev false --entry-file index.js --bundle-output main.jsbundle
  ```

### Troubleshooting (Mobile)
- To reset Metro bundler cache:
  ```bash
  npx react-native start --reset-cache
  ```

### Mobile Highlights
- **Navigation:** `AuthStack` (`LoginScreen`) → `MainTabs` (`Dashboard`, `Products` stack, `Inventory`, `Categories`) and `ProductStack` (`ProductList`, `ProductDetails`, `AddProduct`, `EditProduct`).
- **Mobile UX:** `FlatList` with `keyExtractor`, pull-to-refresh on all main screens, `800ms` debounced search, `KeyboardAvoidingView` + `keyboardShouldPersistTaps="handled"` forms, loading/empty/error states with retry, and `Alert.alert` delete confirmations.

---

## 3. Mock REST API Configuration & Endpoints

Both applications integrate with REST APIs through `src/services/apiClient.js` using Axios. By default, `USE_MOCK_API = true` routes requests to `src/services/mockAdapter.js`, which simulates async latency, persists edits (`localStorage` on web, `AsyncStorage` on mobile), and enforces validation rules.

To switch to a live REST API or `json-server`:
- **Web:** Set `USE_MOCK_API = false` in `react-web/src/services/apiClient.js` and configure `VITE_API_URL` (e.g. `http://localhost:5000/api`).
- **Mobile:** Set `USE_MOCK_API = false` in `react-native/src/services/apiClient.js` and update `API_BASE_URL`.

### Supported Endpoints

| Method | Endpoint | Description | Validation / Rules |
| --- | --- | --- | --- |
| `POST` | `/api/auth/login` | Sign in and return mock JWT + user | Email & password required |
| `GET` | `/api/products` | List products (`?search=`, `?category=`, `?status=`) | — |
| `GET` | `/api/products/:id` | Get single product details | `404` if not found |
| `POST` | `/api/products` | Create product (auto-generates ID) | Name & SKU required, unique SKU (`409`), price `> 0`, quantity `>= 0` |
| `PUT` | `/api/products/:id` | Update existing product | Same validation rules as create |
| `DELETE` | `/api/products/:id` | Delete product | `404` if not found |
| `GET` | `/api/categories` | List categories (`?search=`) | — |
| `POST` | `/api/categories` | Create category | Name required, unique name (`409`) |
| `PUT` | `/api/categories/:id` | Update category | `404` if not found |
| `DELETE` | `/api/categories/:id` | Delete category | `404` if not found |
| `GET` | `/api/inventory` | Get KPI summary, low-stock items, and movement log | Low-stock threshold `<= 5` |
| `POST` | `/api/inventory/adjust` | Add or reduce stock (`ADD` / `REDUCE`) | Prevents negative stock (`400`) |

---

## 4. Project Architecture

```text
react-web/src/                   react-native/src/
├── assets/                      ├── assets/
├── components/                  ├── components/
├── context/                     ├── context/
├── hooks/                       ├── hooks/
├── layouts/                     ├── navigation/
├── pages/                       ├── screens/
├── services/                    ├── services/
├── utils/                       ├── utils/
└── App.jsx                      └── ../App.js
```

- **`services/`**: `apiClient.js`, `mockData.js`, `mockAdapter.js`, `authService.js`, `productService.js`, `categoryService.js`, `inventoryService.js`. UI components never hardcode data.
- **`context/`**: `AuthContext` for session/token management; `ToastContext` (web) for global success/error notifications.
- **`hooks/`**: `useDebounce` (`800ms`) to avoid redundant search requests.
- **`utils/`**: Shared `validators.js`, `formatters.js`, `constants.js`, and `theme.js` (mobile).

---

## 5. Screenshots

### Web Application (`react-web/`)

#### 1. Login
![Login Screen](docs/screenshots/01-web-login.png)

#### 2. Dashboard
![Dashboard](docs/screenshots/02-web-dashboard.png)

#### 3. Product Listing
![Products List](docs/screenshots/03-web-products.png)

#### 4. Add Product (with Frontend Photo Upload)
![Add New Product](docs/screenshots/04-web-add-product.png)

#### 5. Edit Product
![Edit Product](docs/screenshots/05-web-edit-product.png)

#### 6. Category Management
![Categories List](docs/screenshots/06-web-categories.png)

#### 7. Add Category Modal
![Add Category Modal](docs/screenshots/07-web-add-category.jpg)

#### 8. Inventory Management
![Inventory Management](docs/screenshots/08-web-inventory.png)

### Mobile Application (`react-native/`)

#### 1. Login
![Mobile Login Screen](docs/screenshots/01-mobile-login.jpg)

#### 2. Dashboard
![Mobile Dashboard Screen](docs/screenshots/02-mobile-dashboard.jpg)

#### 3. Product Listing
![Mobile Products List Screen](docs/screenshots/03-mobile-products.jpg)

#### 4. Add Product
![Mobile Add Product Screen](docs/screenshots/04-mobile-add-product.jpg)

#### 5. Inventory Management
![Mobile Inventory Screen](docs/screenshots/05-mobile-inventory.jpg)

#### 6. Category Management
![Mobile Categories Screen](docs/screenshots/06-mobile-categories.jpg)

#### 7. Add Category Modal
![Mobile Add Category Modal](docs/screenshots/07-mobile-add-category.jpg)
