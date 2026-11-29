"# VendorBridge-X-Kagnus" 
# VendorBridge – System Design: Diagrams, Explanation and Conclusion
 
> Diagrams are written in Mermaid, which GitHub renders automatically.
 
## Introduction
 
VendorBridge is a full-stack procurement and vendor management system (React + Vite frontend, Node.js/Express backend, MongoDB database). It replaces manual, email-based purchasing with one tracked flow: a company asks vendors for prices, compares them, gets management approval, places an order and pays the invoice. This document explains that flow and the data behind it.
 
---
 
## 1. Procurement Workflow
 
```mermaid
flowchart TD
    A([Start]) --> B[Users register and log in<br/>Roles: Admin, Procurement Officer,<br/>Manager/Approver, Vendor]
    B --> C[Admin or Officer adds Vendor<br/>status: Pending → Active<br/>linked to a Vendor user account]
    C --> D[Procurement Officer creates RFQ<br/>items, deadline, assigned vendors<br/>status: Published]
    D --> E[Assigned vendors are notified]
    E --> F[Vendor submits Quotation<br/>unit price, total, delivery days<br/>one quotation per vendor per RFQ]
    F --> G{Deadline reached?}
    G -- No --> H[Vendor may update quotation<br/>before deadline]
    H --> G
    G -- Yes --> I[Officer compares quotations<br/>and selects one<br/>Quotation: Selected]
    I --> J[Officer submits Approval request<br/>status: Pending]
    J --> K{Manager/Approver decision}
    K -- Rejected --> L[Approval: Rejected<br/>with remarks] --> I
    K -- Approved --> M[Approval: Approved]
    M --> N[Officer creates Purchase Order<br/>status: Issued]
    N --> O[PO status updated<br/>Partially Received → Completed]
    O --> P[Invoice created for PO<br/>status: Issued]
    P --> Q{Payment}
    Q -- Partial --> R[Partially Paid] --> Q
    Q -- Full --> S[Paid]
    Q -- Past due date --> T[Overdue]
    S --> U([End])
 
    ACT[(Activity Log and Notifications<br/>recorded at every step)]
    D -.-> ACT
    F -.-> ACT
    J -.-> ACT
    N -.-> ACT
    P -.-> ACT
```
 
### Explanation
 
1. **Registration and login:** Users sign up and get one of four roles: Admin, Procurement Officer, Manager/Approver or Vendor. Access to every feature depends on the role.
2. **Vendor onboarding:** A vendor record is created with status `Pending`, then made `Active`. It can be linked to a Vendor user account so that vendor can log in and see only their own data.
3. **RFQ creation:** The Procurement Officer creates a Request for Quotation with items, quantities, a deadline and the assigned vendors. It is `Published` and the vendors are notified.
4. **Quotations:** Each assigned vendor submits one quotation per RFQ (unit price, total, delivery days). They can edit it until the deadline.
5. **Selection:** After the deadline the officer compares the quotations and selects one, which becomes `Selected`.
6. **Approval:** The officer sends the selected quotation for approval (`Pending`). A Manager/Approver approves or rejects it with remarks. A rejection sends the officer back to selection.
7. **Purchase Order:** Only an approved quotation can become a PO, which starts as `Issued` and moves through `Partially Received` to `Completed`.
8. **Invoice and payment:** An invoice is raised against the PO. Its status moves through `Issued`, `Partially Paid` and `Paid`, or `Overdue` if the due date passes.
9. **Audit trail:** Notifications and activity logs are recorded along the way, so every action shows who did what and when.
---
 
## 2. Role Responsibilities
 
```mermaid
flowchart LR
    subgraph Admin
        A1[User management]
        A2[Admin settings]
        A3[All officer and approver actions]
    end
    subgraph Procurement_Officer[Procurement Officer]
        P1[Create and manage RFQs]
        P2[Select quotation]
        P3[Request approval]
        P4[Create and update POs]
        P5[Manage invoices]
    end
    subgraph Manager[Manager / Approver]
        M1[View approvals]
        M2[Approve or reject]
    end
    subgraph Vendor
        V1[View assigned RFQs]
        V2[Submit and update quotations]
        V3[View own POs]
        V4[Create and view invoices]
    end
```
 
### Explanation
 
Role-based access control keeps each user inside their own part of the process. Officers run purchasing, Approvers only decide, Vendors only see their own RFQs, orders and invoices, and Admin manages users and settings with access to everything. This is enforced on the backend by the `requireRoles(...)` middleware on each route, not just by hiding buttons in the UI.
 
---
 
## 3. Entity Relationship (ER) Diagram
 
```mermaid
erDiagram
    USER {
        ObjectId _id PK
        string name
        string email UK
        string phone
        string country
        string password
        string role "Admin, Procurement Officer, Manager/Approver, Vendor"
        boolean disabled
    }
 
    VENDOR {
        ObjectId _id PK
        string name
        string category
        string gstNumber
        string contactName
        string email
        string phone
        string status "Pending, Active, Inactive"
        ObjectId user FK "linked account"
        ObjectId createdBy FK
    }
 
    RFQ {
        ObjectId _id PK
        string rfqNumber UK
        string title
        string description
        date deadline
        string status "Draft, Published, Closed, Cancelled, Awarded"
        ObjectId assignedVendors FK "array"
        ObjectId selectedQuotation FK
        ObjectId createdBy FK
    }
 
    RFQ_ITEM {
        string productName
        string description
        number quantity
        string unit
    }
 
    QUOTATION {
        ObjectId _id PK
        ObjectId rfq FK
        ObjectId vendor FK
        number unitPrice
        number totalPrice
        string currency
        number deliveryDays
        string status "Submitted, Selected, Rejected, Withdrawn"
        date submittedAt
    }
 
    APPROVAL {
        ObjectId _id PK
        ObjectId quotation FK "unique"
        ObjectId rfq FK
        ObjectId vendor FK
        ObjectId requestedBy FK
        ObjectId decidedBy FK
        string status "Pending, Approved, Rejected"
        string remarks
        date decidedAt
    }
 
    APPROVAL_TIMELINE {
        string action "Submitted, Approved, Rejected"
        string remarks
        ObjectId performedBy FK
        date performedAt
    }
 
    PURCHASE_ORDER {
        ObjectId _id PK
        string poNumber UK
        ObjectId approval FK "unique"
        ObjectId quotation FK
        ObjectId rfq FK
        ObjectId vendor FK
        ObjectId createdBy FK
        number subtotal
        number taxPercent
        number taxAmount
        number grandTotal
        string status "Issued, Partially Received, Completed, Cancelled"
        date expectedDeliveryDate
    }
 
    PO_ITEM {
        string productName
        number quantity
        string unit
        number unitPrice
        number totalPrice
    }
 
    INVOICE {
        ObjectId _id PK
        string invoiceNumber UK
        ObjectId purchaseOrder FK "unique"
        ObjectId vendor FK
        ObjectId createdBy FK
        date dueDate
        number subtotal
        number taxAmount
        number totalAmount
        number paidAmount
        number balanceAmount
        string status "Draft, Issued, Partially Paid, Paid, Overdue, Cancelled"
    }
 
    NOTIFICATION {
        ObjectId _id PK
        ObjectId recipient FK
        string type
        string title
        string message
        string relatedModel
        ObjectId relatedId
        boolean isRead
    }
 
    ACTIVITY_LOG {
        ObjectId _id PK
        ObjectId actor FK
        string action
        string entityType
        ObjectId entityId
        string description
    }
 
    USER ||--o{ VENDOR : "creates"
    USER |o--o| VENDOR : "linked account"
    USER ||--o{ RFQ : "creates"
    VENDOR }o--o{ RFQ : "assigned to"
    RFQ ||--|{ RFQ_ITEM : "contains"
    RFQ ||--o{ QUOTATION : "receives"
    VENDOR ||--o{ QUOTATION : "submits"
    RFQ |o--o| QUOTATION : "selected"
    QUOTATION ||--o| APPROVAL : "needs"
    USER ||--o{ APPROVAL : "requests / decides"
    APPROVAL ||--|{ APPROVAL_TIMELINE : "tracks"
    APPROVAL ||--o| PURCHASE_ORDER : "results in"
    VENDOR ||--o{ PURCHASE_ORDER : "receives"
    USER ||--o{ PURCHASE_ORDER : "creates"
    PURCHASE_ORDER ||--|{ PO_ITEM : "contains"
    PURCHASE_ORDER ||--o| INVOICE : "billed by"
    VENDOR ||--o{ INVOICE : "issues"
    USER ||--o{ INVOICE : "creates"
    USER ||--o{ NOTIFICATION : "receives"
    USER ||--o{ ACTIVITY_LOG : "performs"
```
 
### Explanation
 
- **User and Vendor:** A User is a login account. A Vendor is a company profile. One User account can be linked to at most one Vendor (unique index).
- **RFQ:** Created by a User, contains one or more embedded items, and is assigned to many Vendors (many-to-many).
- **Quotation:** Links one RFQ and one Vendor. A unique index on (`rfq`, `vendor`) allows only one quotation per vendor per RFQ.
- **Approval:** Exactly one approval per quotation (unique). It stores the requester, the decider and an embedded timeline of Submitted/Approved/Rejected events.
- **Purchase Order:** Created from one approval (unique), and carries embedded line items, tax and totals.
- **Invoice:** One invoice per purchase order (unique), tracking total, paid and balance amounts.
- **Notification and Activity Log:** Both point to a User. Notifications tell a user about events, and the activity log records what each actor did to which entity.
- **Embedded vs referenced data:** Items and timeline entries are embedded inside their parent documents because they are always read together. Everything else is linked by ObjectId references.
---
 
## 4. Document Chain
 
```mermaid
flowchart LR
    RFQ --> Quotation --> Approval --> PO[Purchase Order] --> Invoice
```
 
### Explanation
 
Each document leads to exactly one next document, and the unique constraints enforce this: no PO without an approval, no approval without a selected quotation, and no invoice without a PO. This gives a complete, traceable history from request to payment.
 
---
 
## Conclusion
 
VendorBridge turns the procurement cycle into one controlled, auditable system. The workflow diagram shows the order of steps and who is responsible for each. The role diagram shows how permissions keep duties separate. The ER diagram shows how the data is structured so that one RFQ can be followed through to its quotation, approval, purchase order and invoice.
 
**Key strengths**
- Clear separation of duties with four roles
- Fair vendor comparison, with one quotation per vendor and a deadline
- Mandatory approval before any order is placed
- Full traceability through activity logs and notifications
- Secure design: JWT authentication, hashed passwords, rate limiting
**Possible future improvements**
- File upload for RFQ attachments and invoice documents
- Email notifications alongside in-app ones
- Payment gateway integration
- Vendor ratings and performance reports
- Automated tests and CI checks in GitHub Actions
 