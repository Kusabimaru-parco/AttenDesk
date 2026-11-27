# AttenDesk — Full-GUI Seminar Registration & QR Check-In App

A commercial, white-labelable **Seminar Registration, QR Code Ticketing, Automated Email Delivery, and On-Site Check-In** application designed to be easy for anyone to use — no terminal or coding required for your buyers.

## Easy-to-Use GUI Highlights

- **Guided 3-Step Setup Wizard (`/setup`)**: Buyers personalize their Brand Name, Logo Upload, Brand Color, Organizer Account, and Email Delivery visually on first launch.
- **Full Sidebar Organizer Studio (`/admin`, `/scanner`, `/settings`, `/help`)**: Clean desktop-class app layout with mobile drawer support.
- **Visual Seminar & Form Builder**: Upload custom Event Banner images, toggle required fields (Organization / Contact Number), and customize ticket categories.
- **Printable "Scan to Register" QR Posters**: One-click printable walk-in registration posters for every seminar.
- **Connect Staff Phones (Wi-Fi QR Code)**: Click **Connect Staff Phones** in the sidebar to display a QR code that lets event staff open the Check-In Scanner on their smartphones immediately.
- **Built-In Quick-Start User Guide (`/help`)**: Step-by-step visual instructions right inside the app.
- **One-Click Windows Launcher (`Launch AttenDesk.bat`)**: Double-click to launch the app and open the GUI automatically.
- **Standalone Desktop App / `.exe` Packaging (`desktop/main.js`)**: Ready for Electron desktop mode and Windows `.exe` installer builds.

---

## How to Run

### Option 1: Double-Click (Easiest for Non-Technical Users)
Double-click **`Launch AttenDesk.bat`** in the project folder. It automatically starts the app and opens the GUI in your browser at `http://localhost:4000`.

### Option 2: Command Line (Web / Cloud Server)
```bash
npm run install:all
npm run build
npm start
```

### Option 3: Build a Sellable Windows `.exe` Desktop App
```bash
npm install -D electron electron-builder
npm run build:exe
```
This builds a standalone Windows installer (`.exe`) and portable `.exe` in `dist/` that you can sell and deliver directly to customers!

---

## Default Demo Credentials
- **Email**: `admin@attendesk.app`
- **Password**: `admin123`
- Run the **Setup Wizard** (`/setup`) from the sidebar to customize your brand, logo, and admin password in seconds.
