<div align="center">

<img src="assets/gigflow-icon.png" width="100" alt="GigFlow logo"/>

# GigFlow

### Smart Task Management for Gig Workers

*Plan your work. Prioritize deadlines. Stay productive.*

![React Native](https://img.shields.io/badge/React_Native-Mobile-204D3C?style=for-the-badge&logo=react)
![Expo](https://img.shields.io/badge/Expo-SDK_58-204D3C?style=for-the-badge&logo=expo)
![TypeScript](https://img.shields.io/badge/TypeScript-Enabled-204D3C?style=for-the-badge&logo=typescript)
![Firebase](https://img.shields.io/badge/Firebase-Backend-FFCA28?style=for-the-badge&logo=firebase)
![Tests](https://img.shields.io/badge/Tests-33%2F33_Passed-success?style=for-the-badge)

[**Download Android APK**](https://expo.dev/accounts/amanyad2036/projects/gigflow/builds/74733ab1-bf76-46df-bc3d-9ef6e52bbff9) | [**Watch Demo Video**](https://drive.google.com/file/d/1vceGysbRb15ZRbfyDAM-qAXRPHyjaIXa/view?usp=sharing)

</div>

---

## Overview

GigFlow is a modern mobile productivity application designed
for gig workers managing client assignments, overlapping
deadlines and daily responsibilities.

Built for the **WhatBytes React Native Developer Intern
assignment**, GigFlow goes beyond basic task management by
combining intelligent deadline views, real-time synchronization,
reactive state management and a polished Material Design interface.

## Application Preview

<div align="center">

<img src="docs/screenshots/dashboard.jpeg" alt="GigFlow productivity dashboard" width="320"/>

**GigFlow Productivity Dashboard**

</div>

## Core Features

- Firebase email/password registration and authentication
- Persistent user sessions
- Create, view, edit and delete tasks
- Task title, description, due date and priority
- Mark tasks as complete or incomplete
- Combined priority and completion-status filtering
- Automatic earliest-due-date sorting
- Real-time Cloud Firestore synchronization
- User-specific task isolation
- Local caching for offline viewing
- Responsive Material Design interface

## Innovative Features

| Feature | Product Benefit |
|---------|-----------------|
| Productivity Dashboard | Visualize progress, pending tasks and deadlines |
| Smart Deadline Views | Filter tasks by Today, Overdue and Upcoming |
| Live Multi-word Search | Quickly discover relevant tasks |
| Advanced Filter Panel | Combine priority, status, search and deadlines |
| Quick-start Templates | Create routine client tasks with editable defaults |
| Next-Due Task Shortcut | Immediately access the earliest unfinished task |
| Synchronization Indicators | Understand connectivity and cached data status |
| Accessible UI | Consistent controls, visual feedback and priority indicators |

## Architecture

GigFlow follows **Clean Architecture** with event-driven
RxJS BLoC state management.

```mermaid
flowchart TD
    UI[React Native Screens] -->|User Events| BLOC[RxJS BLoCs]
    BLOC --> DOMAIN[Domain Use Cases]
    DOMAIN --> REPO[Repository Contracts]
    REPO --> DATA[Data Implementations]
    DATA --> AUTH[Firebase Authentication]
    DATA --> DB[Cloud Firestore]
    DATA --> CACHE[AsyncStorage]
    BLOC -->|Observable State| UI
```

### Architecture Layers

| Layer | Responsibilities |
|-------|------------------|
| Presentation | Screens, components, navigation, themes and BLoCs |
| Domain | Business rules, entities, validation and use cases |
| Data | Repository implementations, Firebase and local cache |
| Core | Configuration, error handling and shared utilities |

### Project Structure

```text
GigFlow/
├── assets/
├── src/
│   ├── core/
│   │   ├── config/
│   │   ├── errors/
│   │   └── utils/
│   ├── domain/
│   │   ├── entities/
│   │   ├── repositories/
│   │   └── usecases/
│   ├── data/
│   │   ├── datasources/
│   │   ├── models/
│   │   └── repositories/
│   └── presentation/
│       ├── blocs/
│       ├── components/
│       ├── navigation/
│       ├── screens/
│       └── theme/
├── tests/
├── docs/
│   └── screenshots/
├── App.tsx
├── app.json
├── firestore.rules
├── firebase.json
└── eas.json
```

### State Management Decision

The assignment specifies React Native alongside BLoC/Riverpod,
which are commonly associated with Flutter.

GigFlow implements the BLoC architectural pattern using
TypeScript and RxJS, ensuring separation of concerns,
predictable state transitions and independently testable
business logic.

A dedicated TaskDiscoveryBloc handles search and deadline
views while preserving the original task management BLoC.

## Technology Stack

| Category | Technology |
|----------|------------|
| Mobile Framework | React Native |
| Development Platform | Expo SDK 58 |
| Programming Language | TypeScript |
| State Management | RxJS BLoC |
| Authentication | Firebase Authentication |
| Cloud Database | Cloud Firestore |
| Local Persistence | AsyncStorage |
| User Interface | React Native Paper, Ionicons |
| Navigation | React Navigation |
| Testing | Jest |
| Distribution | Expo EAS Build |

## Getting Started

### 1. Install Dependencies

After cloning the repository:

```bash
npm ci
```

### 2. Configure Firebase

1. Create a Firebase project.
2. Register a web application.
3. Copy `.env.example` to `.env`.
4. Configure Firebase client environment variables.
5. Enable email/password authentication.
6. Create a Cloud Firestore database.
7. Publish the provided `firestore.rules`.

### 3. Launch the Application

```bash
npx expo start
```

### 4. Generate Android APK

Link your own EAS project and configure the Firebase
environment variables in the preview environment.

```bash
npx eas-cli@latest build --platform android --profile preview
```

## Quality Assurance

| Verification | Result |
|--------------|--------|
| TypeScript Compilation | Passed |
| Automated Tests | 33/33 Passed |
| Expo Doctor | 20/20 Passed |
| Android APK Generation | Successful |
| Physical Android Device Testing | Passed |
| iOS JavaScript Bundle Export | Successful |

### Run Tests

```bash
npm run typecheck
npm test
npx expo-doctor@latest
```

Automated tests cover:

- Authentication use cases
- Task input validation
- Date validation
- Task filtering and sorting
- Data model parsing
- BLoC state transitions
- Offline cache behavior
- Live search and deadline views
- Quick-start templates

Physical iOS testing has not been performed.

## Security

Task documents follow a user-specific Firestore structure:

```text
/users/{userId}/tasks/{taskId}
```

Firestore security rules restrict users to their own task
documents and validate stored task fields.

Private credentials and Android signing keys are excluded
from the repository.

## Offline Behavior

Previously synchronized tasks remain accessible through local
caching when connectivity is unavailable.

Task modifications require an active connection.
Durable offline write synchronization is outside the
current implementation scope.

## Deployment

The standalone Android application is distributed through
Expo EAS Build and does not require Expo Go or a running
Metro development server.

**[Download GigFlow APK](https://expo.dev/accounts/amanyad2036/projects/gigflow/builds/74733ab1-bf76-46df-bc3d-9ef6e52bbff9)**

---

<div align="center">

**GigFlow**

Built for the WhatBytes React Native Developer Intern Assignment

</div>

