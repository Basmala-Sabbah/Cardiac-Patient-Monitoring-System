# Cardiac Patient Monitoring System

A doctor-facing front-end web application for monitoring and managing synthetic cardiac patient data.

The system provides a responsive dashboard for viewing patients, patient details, vital-sign records, appointments, and reports. It demonstrates modern front-end development using HTML5, Tailwind CSS, and JavaScript.

> **Note:** This project uses synthetic/sample patient data only. It does not use real patient information and does not provide clinical decision-making.

---

## Project Overview

The **Cardiac Patient Monitoring System** is an individual Front-End Web project designed to demonstrate the concepts covered in the Front-End Web training track.

The application allows users to:

* View dashboard statistics and information.
* View and search patient records.
* View detailed patient information.
* Monitor vital-sign records.
* Add, edit, and delete vital-sign records.
* View and manage appointments.
* Search and filter appointment records.
* View reports.
* Receive clear success and error feedback.
* Use the application on different screen sizes.

---

## Main Features

### Dashboard

* Displays patient statistics and summary cards.
* Displays recent vital-sign information.
* Displays upcoming appointments.
* Provides navigation to the main system sections.
* Supports responsive layouts and dark mode.

### Patients

* Displays patient records.
* Supports patient search.
* Supports filtering.
* Displays empty/no-results feedback.
* Provides access to patient details.

### Patient Details

* Displays selected patient information.
* Displays demographic information.
* Displays patient vital information and history.
* Handles loading and error states.

### Vital Signs

* Displays vital-sign records.
* Provides status indicators.
* Supports searching/filtering records.
* Allows adding new vital-sign records.
* Allows editing existing records.
* Allows deleting records.
* Includes form validation.
* Provides success and error feedback.

### Appointments

* Displays appointment records.
* Supports searching and filtering.
* Allows adding appointments.
* Allows editing appointments.
* Allows deleting appointments.
* Includes form validation.
* Provides success and error feedback.
* Uses LocalStorage to preserve changes.

### Reports

* Displays patient-related report information.
* Supports searching and filtering.
* Handles loading states.
* Handles empty states.
* Handles error states.

---

## Technologies Used

* **HTML5**
* **Tailwind CSS**
* **JavaScript ES6+**
* **DOM Manipulation**
* **JavaScript Events**
* **Fetch API**
* **Async/Await**
* **Local JSON Data**
* **LocalStorage**
* **Git & GitHub**
* **Visual Studio Code**

---

## Data Source

The application uses synthetic local JSON data so that it can run independently without requiring a backend server or database.

The main data files are stored in:

```text
src/data/
```

The project includes data for:

* Patients
* Appointments
* Users

Data is loaded asynchronously using the **Fetch API** and `async/await`.

Example:

```javascript
const response = await fetch("../src/data/patients.json");

if (!response.ok) {
    throw new Error("Failed to load patient data");
}

const patients = await response.json();
```

The project does not use real patient data.

---

## JavaScript Data Flow

The application follows this general data flow:

```text
Local JSON Data
      ↓
Fetch API
      ↓
async/await
      ↓
JavaScript Functions
      ↓
DOM Manipulation
      ↓
User Interface
```

User interactions such as searching, filtering, submitting forms, editing, and deleting records are handled through JavaScript events and DOM updates.

---

## UX States

The application provides different states to improve the user experience.

### Loading State

Displayed while asynchronous data is being loaded.

### Success State

Displayed after successful operations such as adding, editing, or deleting records.

### Empty State

Displayed when there is no available data or when a search/filter returns no matching results.

### Error State

Displayed when data cannot be loaded or an operation fails.

---

## Form Validation

The application includes validation for user input and forms.

Validation includes:

* Required fields.
* Valid input values.
* Vital-sign value ranges.
* Blood-pressure format validation.
* Appointment form validation.
* Clear validation feedback.
* Success and error messages.

---

## LocalStorage

LocalStorage is used to preserve front-end application state and user changes.

The application uses LocalStorage for data such as:

* User/login state.
* User role.
* Theme preference.
* Notifications.
* Patient updates.
* Vital-sign records.
* Appointment updates.

---

## Project Structure

```text
Medical-updated-v2/
│
├── index.html
├── README.md
├── TESTING.md
├── package.json
├── tailwind.config.js
│
├── pages/
│
├── src/
│   ├── data/
│   │   ├── patients.json
│   │   ├── appointments.json
│   │   └── users.json
│   │
│   ├── features/
│   │   ├── dashboard/
│   │   ├── patients/
│   │   ├── vital-signs/
│   │   ├── appointments/
│   │   └── reports/
│   │
│   ├── js/
│   │
│   ├── styles/
│   │   └── input.css
│   │
│   └── utils/
│
├── assets/
│
└── styles/
    └── output.css
```

---

## Application Pages

The main application sections are:

```text
Login
Dashboard
Patients
Patient Details
Vital Signs
Appointments
Reports
```

---

## Running the Project

### 1. Clone the Repository

```bash
git clone <YOUR-GITHUB-REPOSITORY-URL>
```

### 2. Open the Project

Open the project folder using **Visual Studio Code**.

### 3. Run the Application

Because the project loads local JSON files using the Fetch API, it should be run through a local development server.

Using the **Live Server** extension in Visual Studio Code:

1. Open the project in Visual Studio Code.
2. Open the main `index.html` file.
3. Right-click the file.
4. Select **Open with Live Server**.
5. The application will open in the browser.

---

## Responsive Design

The application uses Tailwind CSS responsive utility classes to support different screen sizes.

The interface includes responsive:

* Dashboard layouts.
* Navigation and sidebar.
* Cards.
* Tables.
* Forms.
* Buttons.
* Patient information sections.

Dark mode is also supported throughout the interface.

---

## Accessibility

The project uses semantic HTML5 structure and basic accessibility practices, including:

* Semantic HTML elements.
* Labels for form inputs.
* Buttons for interactive actions.
* Clear feedback messages.
* Readable text and visual hierarchy.
* Accessible navigation structure.

---

## Testing

The project was tested manually in the browser.

Testing covers:

* Main user flow.
* Navigation.
* Patient search.
* Patient filtering.
* Patient details.
* Vital-sign operations.
* Appointment operations.
* Form validation.
* Loading states.
* Empty states.
* Success feedback.
* Error handling.
* Responsive layouts.
* Browser console.
* Fetch API data loading.

A detailed testing checklist is available in:

```text
TESTING.md
```

---

## Main User Journey

The main user flow is:

```text
Open Application
      ↓
Dashboard
      ↓
Patients
      ↓
Search Patient
      ↓
Open Patient Details
      ↓
View Vital Signs
      ↓
Open Appointments
      ↓
Add / Edit / Delete Appointment
      ↓
Return to Dashboard
```

The complete user journey was tested successfully.

---

## Project Scope

### In Scope

* Doctor-facing cardiac monitoring dashboard.
* Synthetic patient data.
* Patient list and search.
* Patient details.
* Vital-sign records.
* Appointments.
* Reports.
* Search and filtering.
* Form validation.
* Responsive front-end interface.
* Fetch API integration.
* LocalStorage-based front-end persistence.

### Out of Scope

* Backend implementation.
* Database implementation.
* Authentication server.
* Cloud infrastructure.
* Real patient data.
* Clinical decision-making.

---

## Testing Environment

**Application Type:** Front-End Web Application

**Technologies:** HTML5, Tailwind CSS, JavaScript ES6+

**Data Source:** Local synthetic JSON / mock data

**Testing Method:** Manual browser-based functional testing

**Development Environment:** Visual Studio Code + Local Development Server

---

## Author

**Basmala Sabbah**

Computer Engineering
Front-End Web Development

---

## Project Requirements

This project was developed according to the **Front-End Web Track – Student Individual Project Guide**.

The project demonstrates:

* HTML5 semantic structure.
* Tailwind CSS and responsive design.
* JavaScript DOM manipulation and events.
* Reusable JavaScript functions.
* Fetch API integration.
* `async/await`.
* Local synthetic JSON data.
* Loading, empty, success, and error states.
* Form and search validation.
* Browser-based functional testing.
* README and project documentation.
