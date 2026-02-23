# DocVault - Secure Document Management Hub

A modern, secure document management system built with React, Node.js, Express, and MongoDB.

![DocVault](https://img.shields.io/badge/Version-1.0.0-blue)
![React](https://img.shields.io/badge/React-18.x-61DAFB)
![Node.js](https://img.shields.io/badge/Node.js-20.x-339933)

## ✨ Features

### Core Features
- 📁 **Document Management** - Upload, organize, preview, and version-control documents
- 🔒 **Military-Grade Security** - End-to-end encryption, signed URLs
- 🔍 **Instant Search** - OCR-powered full-text search
- 📤 **Smart Sharing** - Expiring links, PIN protection, one-time access
- 🔑 **Access Controls** - View-only or download permissions, watermarks

### Advanced Features
- 📊 **Popular Documents** - Track most viewed/downloaded documents
- ☁️ **Cloud Import** - Import from Google Drive, Dropbox, OneDrive
- 🖼️ **PDF Watermarking** - Custom text, position, opacity
- 👥 **Secure Sharing** - Password/PIN protection, expiration dates

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- MongoDB Atlas account
- npm or yarn

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/palakbatra26/secure-document-hub.git
cd secure-document-hub
```

2. **Install frontend dependencies**
```bash
npm install
```

3. **Install backend dependencies**
```bash
cd server
npm install
```

4. **Configure environment variables**

Create `server/.env`:
```env
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
PORT=5000
FRONTEND_URL=http://localhost:5173

# SMTP Configuration (for emails)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
```

5. **Run the development servers**

Frontend:
```bash
npm run dev
```

Backend:
```bash
cd server
npm run dev
```

## 📁 Project Structure

```
secure-document-hub/
├── src/                    # React frontend
│   ├── components/         # UI components
│   │   ├── dashboard/     # Dashboard components
│   │   └── landing/       # Landing page components
│   ├── pages/             # Page components
│   ├── services/          # API services
│   └── hooks/             # Custom React hooks
├── server/                # Express backend
│   ├── controllers/      # Route controllers
│   ├── models/            # MongoDB models
│   ├── routes/           # API routes
│   └── services/         # Business logic
└── uploads/               # File uploads
```

## 🔧 API Endpoints

### Documents
- `GET /api/documents` - Get all documents
- `POST /api/documents/upload` - Upload documents
- `GET /api/documents/popular` - Get popular documents
- `GET /api/documents/stats` - Get document statistics
- `POST /api/documents/import-url` - Import from URL

### Sharing
- `POST /api/shares` - Create share link
- `GET /api/shares` - Get all shares
- `DELETE /api/shares/:id` - Delete share

## 📝 License

MIT License - feel free to use this project for learning or commercial purposes.

---

Built with ❤️ by [Palak Batra](https://github.com/palakbatra26)
