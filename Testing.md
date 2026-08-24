# Cardiac Patient Monitoring System — Testing Checklist

## 1. Testing Overview

The application was tested manually in the browser to verify the main user flow, navigation, data loading, forms, search and filtering, validation, user feedback, responsive design, and error handling.

Testing was performed using the browser with the application running through a local development server.

---

## 2. Main User Flow

| #  | Test Case                         | Expected Result                                  | Status |
| -- | --------------------------------- | ------------------------------------------------ | ------ |
| 1  | Open the application              | The application loads successfully               | ✓      |
| 2  | Navigate to Dashboard             | Dashboard opens and displays summary information | ✓      |
| 3  | Navigate to Patients              | Patient list is displayed                        | ✓      |
| 4  | Search for a patient              | Matching patients are displayed                  | ✓      |
| 5  | Search for a non-existing patient | Empty/no-results message is displayed            | ✓      |
| 6  | Open patient details              | Selected patient's information is displayed      | ✓      |
| 7  | Open Vital Signs                  | Vital-sign records are displayed                 | ✓      |
| 8  | Navigate to Appointments          | Appointment records are displayed                | ✓      |
| 9  | Add an appointment                | New appointment is added successfully            | ✓      |
| 10 | Edit an appointment               | Appointment information is updated               | ✓      |
| 11 | Delete an appointment             | Appointment is removed successfully              | ✓      |
| 12 | Return to Dashboard               | Dashboard remains functional after navigation    | ✓      |

---

## 3. Patient Search and Filtering

| # | Test Case                         | Expected Result                                 | Status |
| - | --------------------------------- | ----------------------------------------------- | ------ |
| 1 | Enter an existing patient name    | Matching patient is displayed                   | ✓      |
| 2 | Enter a partial patient name      | Matching results are displayed                  | ✓      |
| 3 | Enter an ID that exists           | Correct patient is displayed                    | ✓      |
| 4 | Enter a value that does not exist | No-results/empty state is displayed             | ✓      |
| 5 | Clear the search field            | Full patient list is displayed again            | ✓      |
| 6 | Use patient filters               | Results update according to the selected filter | ✓      |

---

## 4. Vital Signs Testing

| # | Test Case                                  | Expected Result                                               | Status |
| - | ------------------------------------------ | ------------------------------------------------------------- | ------ |
| 1 | Open Vital Signs page                      | Vital-sign records load successfully                          | ✓      |
| 2 | Add a valid vital-sign record              | Record is added successfully                                  | ✓      |
| 3 | Submit the form with missing required data | Validation message is displayed                               | ✓      |
| 4 | Enter an invalid vital-sign value          | Invalid input is rejected or validation feedback is displayed | ✓      |
| 5 | Edit an existing record                    | Updated information is displayed                              | ✓      |
| 6 | Delete a record                            | Selected record is removed                                    | ✓      |
| 7 | Search/filter vital records                | Matching records are displayed                                | ✓      |

---

## 5. Appointment Testing

| # | Test Case                             | Expected Result                              | Status |
| - | ------------------------------------- | -------------------------------------------- | ------ |
| 1 | Open Appointments page                | Appointment data loads successfully          | ✓      |
| 2 | Search for an appointment             | Matching appointments are displayed          | ✓      |
| 3 | Add a valid appointment               | Appointment is added successfully            | ✓      |
| 4 | Submit an incomplete appointment form | Validation feedback is displayed             | ✓      |
| 5 | Enter invalid form data               | Invalid data is rejected                     | ✓      |
| 6 | Edit an appointment                   | Updated appointment information is displayed | ✓      |
| 7 | Delete an appointment                 | Appointment is removed successfully          | ✓      |
| 8 | Search for a non-existing appointment | Empty/no-results state is displayed          | ✓      |

---

## 6. UX States Testing

### Loading State

| Test                                       | Expected Result                                         | Status |
| ------------------------------------------ | ------------------------------------------------------- | ------ |
| Open a page that loads data asynchronously | Loading indicator/message appears while data is loading | ✓      |

### Success State

| Test                     | Expected Result               | Status |
| ------------------------ | ----------------------------- | ------ |
| Successfully add data    | Success feedback is displayed | ✓      |
| Successfully edit data   | Success feedback is displayed | ✓      |
| Successfully delete data | Success feedback is displayed | ✓      |

### Empty State

| Test                               | Expected Result                             | Status |
| ---------------------------------- | ------------------------------------------- | ------ |
| Search for unavailable data        | Clear no-results/empty message is displayed | ✓      |
| Load a data source with no records | Empty-state message is displayed            | ✓      |

### Error State

| Test                                      | Expected Result                                         | Status |
| ----------------------------------------- | ------------------------------------------------------- | ------ |
| Data loading fails                        | Clear error message is displayed                        | ✓      |
| Invalid/unavailable data source is tested | Application handles the error without breaking the page | ✓      |

---

## 7. Form Validation

| # | Test Case                              | Expected Result                                                | Status |
| - | -------------------------------------- | -------------------------------------------------------------- | ------ |
| 1 | Submit form with empty required fields | Required-field validation is displayed                         | ✓      |
| 2 | Enter invalid values                   | Validation feedback is displayed                               | ✓      |
| 3 | Enter valid values                     | Form is submitted successfully                                 | ✓      |
| 4 | Correct invalid input                  | Validation message disappears or submission becomes successful | ✓      |

---

## 8. Navigation Testing

| # | Test Case                       | Expected Result                                           | Status |
| - | ------------------------------- | --------------------------------------------------------- | ------ |
| 1 | Dashboard navigation            | Dashboard opens correctly                                 | ✓      |
| 2 | Patients navigation             | Patients page opens correctly                             | ✓      |
| 3 | Patient Details navigation      | Patient details page opens correctly                      | ✓      |
| 4 | Vital Signs navigation          | Vital Signs page opens correctly                          | ✓      |
| 5 | Appointments navigation         | Appointments page opens correctly                         | ✓      |
| 6 | Reports navigation              | Reports page opens correctly                              | ✓      |
| 7 | Sidebar/navigation interactions | Navigation works correctly on desktop and smaller screens | ✓      |

---

## 9. Responsive Testing

| # | Test Case                      | Expected Result                     | Status |
| - | ------------------------------ | ----------------------------------- | ------ |
| 1 | Desktop screen                 | Layout is readable and functional   | ✓      |
| 2 | Tablet-sized screen            | Layout adapts correctly             | ✓      |
| 3 | Mobile-sized screen            | Content remains usable and readable | ✓      |
| 4 | Sidebar on smaller screen      | Navigation remains accessible       | ✓      |
| 5 | Tables/cards on smaller screen | Content does not break the layout   | ✓      |
| 6 | Forms on smaller screen        | Inputs and buttons remain usable    | ✓      |

---

## 10. Browser Console Testing

| # | Test Case                       | Expected Result                                 | Status |
| - | ------------------------------- | ----------------------------------------------- | ------ |
| 1 | Open the application            | No unexpected JavaScript errors appear          | ✓      |
| 2 | Navigate through all main pages | No unexpected console errors appear             | ✓      |
| 3 | Perform main interactions       | No unexpected errors appear during interactions | ✓      |
| 4 | Load JSON data                  | Fetch requests work successfully                | ✓      |

---

## 11. Final User Journey

The following complete user journey was tested:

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

### Expected Result

The complete flow works successfully without breaking navigation, data rendering, forms, search, or user feedback.

**Status:** ✓ Passed

---

## 12. Final Testing Result

The following tests were successfully completed:

* ✓ Main pages work correctly.
* ✓ Navigation works correctly.
* ✓ Patient search works correctly.
* ✓ Patient filters work correctly.
* ✓ Patient details work correctly.
* ✓ Vital-sign interactions work correctly.
* ✓ Appointment interactions work correctly.
* ✓ Form validation works correctly.
* ✓ Fetch API data loading works correctly.
* ✓ Loading states are displayed correctly.
* ✓ Empty states are displayed correctly.
* ✓ Success feedback is displayed correctly.
* ✓ Error handling works correctly.
* ✓ Responsive layouts work correctly.
* ✓ Browser console was checked successfully.
* ✓ The complete main user journey works successfully.

### Final Status

**Project Functionality:** ✓ Passed

**Functional Testing:** ✓ Passed

**Form and Search Validation:** ✓ Passed

**Error Handling:** ✓ Passed

**Responsive Testing:** ✓ Passed

**Testing Documentation:** ✓ Completed

---

## Testing Environment

**Application Type:** Front-End Web Application

**Technologies:** HTML5, Tailwind CSS, JavaScript ES6+

**Data Source:** Local synthetic JSON / mock data

**Testing Method:** Manual browser-based functional testing

**Development Environment:** Visual Studio Code + Local Development Server
