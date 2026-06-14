# Online Examination & Proctoring Platform - System Flow Document

## High Level Workflow

Admin Creates Exam
↓
Questions Added
↓
Students Assigned
↓
Exam Scheduled
↓
Student Login
↓
Identity Verification
↓
Webcam Permission
↓
Exam Starts
↓
Live Monitoring
↓
Auto Submission
↓
Evaluation
↓
Results Generated
↓
Analytics Dashboard Updated

---

## Exam Creation Flow

Admin Login
↓
Create Exam
↓
Set Duration
↓
Add Questions
↓
Publish Exam

---

## Student Examination Flow

Student Login
↓
Open Exam
↓
Grant Webcam Access
↓
Identity Verification
↓
Exam Starts
↓
Timer Running
↓
Answer Questions
↓
Submit Exam

If Time Ends

Timer Expires
↓
Auto Submit

---

## Proctoring Flow

Student Starts Exam
↓
Camera Activated
↓
WebRTC Stream Starts
↓
Monitor Activity

Checks:

* Face Present
* Multiple Faces
* Camera Disabled
* Tab Switching

Suspicious Activity
↓
Create Log Entry
↓
Notify Admin

---

## Evaluation Flow

Student Submission
↓
Retrieve Answers
↓
Compare With Correct Answers
↓
Calculate Score
↓
Store Result
↓
Generate Report

---

## Result Workflow

Evaluation Complete
↓
Result Created
↓
Dashboard Updated
↓
Student Views Score
↓
Admin Views Analytics

---

## Analytics Workflow

Results Database
↓
Aggregate Scores
↓
Generate Charts

Display:

* Average Score
* Pass Percentage
* Top Performers
* Exam Difficulty Analysis

---

## Complete User Journey

Admin Creates Exam
↓
Questions Added
↓
Exam Published
↓
Student Login
↓
Camera Verification
↓
Exam Attempted
↓
Monitoring Active
↓
Exam Submitted
↓
Auto Evaluation
↓
Results Generated
↓
Analytics Dashboard Updated
