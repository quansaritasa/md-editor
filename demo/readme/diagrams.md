# Diagram gallery

Every diagram kind the viewer draws, from small to large. Drag to pan, scroll or use the buttons to zoom, open fullscreen, and click a node to focus it.

## Flowchart: a release pipeline

Subgraphs, every common node shape, labelled and dotted edges, and a loop back.

```mermaid
flowchart LR
  dev([Developer push]) --> lint[Lint & format]
  subgraph CI[Continuous integration]
    direction TB
    lint --> unit[Unit tests]
    lint --> types[Type check]
    unit --> cov{Coverage >= 80%?}
    types --> cov
    cov -->|no| fail[[Fail build]]
    cov -->|yes| build[(Build artifacts)]
  end
  subgraph CD[Delivery]
    direction TB
    stage[/Deploy to staging/] --> smoke{{Smoke tests}}
    smoke -->|pass| approve{Manual approval?}
    approve -->|approved| prod[/Deploy to production/]
    approve -.->|rejected| rollback[Roll back]
    smoke -->|fail| rollback
  end
  build --> stage
  prod --> monitor((Monitor))
  monitor -.->|alert| incident>Open incident]
  incident -.-> dev
  fail -.->|fix| dev
  rollback -.-> dev
```

## Swatches: the diagram colours

Every diagram draws from one set of seventeen swatches, each a pale fill with a border and a dark ink of its own hue. Branches, class boxes, states, ER tables, gantt sections and participants take them in turn — arrows and lifelines in their node's border; pick one for a node with a class — `A:::swatch3`, `class A swatch3`, or by name, `A:::swatchRose`.

```mermaid
flowchart LR
  s1[1 amber]:::swatch1 ~~~ s2[2 blue]:::swatch2 ~~~ s3[3 rose]:::swatch3 ~~~ s4[4 violet]:::swatch4 ~~~ s5[5 lime]:::swatch5
  s6[6 peach]:::swatch6 ~~~ s7[7 sky]:::swatch7 ~~~ s8[8 fuchsia]:::swatch8 ~~~ s9[9 mint]:::swatch9 ~~~ s10[10 slate]:::swatch10
  s11[11 red]:::swatch11 ~~~ s12[12 green]:::swatch12 ~~~ s13[13 indigo]:::swatch13 ~~~ s14[14 gold]:::swatch14
  s15[15 cocoa]:::swatch15 ~~~ s16[16 navy]:::swatch16 ~~~ s17[17 berry]:::swatch17
```

## Pie: where review time goes

```mermaid
pie showData
  title Review time by area
  "Rendering" : 34
  "Diagrams" : 27
  "Themes" : 18
  "Editor" : 12
  "Docs" : 9
```

## Flowchart: Qview app structure

The component layers from Qview's `docs/app-structure.md`.

```mermaid
flowchart TB
  UI["<b>Renderer UI</b> — src/renderer/<br/>206 files + 8 vendor scripts · &lt;script&gt; tags"]
  BR["<b>Bridge</b> — preload.js<br/>window.api · webUtils"]
  MAIN["<b>App & IPC</b> — main.js, ipc.js, ipc-*.js<br/>ipc.js registers 11 handler modules"]
  LEAF["<b>Leaf services</b><br/>parsers, walkers, runners"]
  OS["<b>OS & vendor</b><br/>disk, watchers, git/gh, Finder"]
  UI -- "window.api.&lt;method&gt;() → ipcRenderer.invoke" --> BR
  BR -- "ipcMain.handle / on" --> MAIN
  MAIN -- "require()" --> LEAF
  LEAF --> OS
```

## Sequence: Qview opens a file

From the same document: the renderer asks the main process through the preload bridge.

```mermaid
sequenceDiagram
  participant R as Renderer
  participant P as preload
  participant I as ipc-tree / ipc-file
  participant L as leaf
  participant O as OS / disk
  R->>P: treeload → api.listTree(root)
  P->>I: invoke('list-tree')
  I->>L: fs-utils → fs-list reads dirs
  L->>O: readdir
  I-->>R: entries → treedesc builds descriptors
  R->>R: treewindow paints visible rows only
  R->>P: click → openfile → api.readFile(path)
  P->>I: invoke('read-file')
  I->>O: stat · size cap · read file
  I-->>R: text → active tab renders (md-* / codeview)
  R->>P: openfile → api.watch(path)
  P->>I: invoke('watch')
  I->>L: fs-watch watches the file
  I-->>R: push 'file-changed' → reload
```

## ERD: Northwind

Generated from the entity specs in dspec's `apps/northwind/spec`. Tables are coloured by how many others they link to.

```mermaid
erDiagram
  CATEGORY {
    int CategoryID PK
    string CategoryName
    string Description
  }
  CUSTOMER {
    string CustomerID PK
    string CompanyName
    string ContactName
    string ContactTitle
    string Address
    string City
    string Region
    string PostalCode
    string Country
    string Phone
    string Fax
  }
  EMPLOYEE {
    int EmployeeID PK
    string LastName
    string FirstName
    string Title
    string TitleOfCourtesy
    date BirthDate
    date HireDate
    string Address
    string City
    string Region
    string PostalCode
    string Country
    string HomePhone
    string Extension
    string Notes
    int ReportsTo FK
  }
  ORDERDETAIL {
    int OrderID PK, FK
    int ProductID PK, FK
    decimal UnitPrice
    int Quantity
    decimal Discount
  }
  ORDER {
    int OrderID PK
    string OrderNo
    string CustomerID FK
    int EmployeeID FK
    date OrderDate
    date RequiredDate
    date ShippedDate
    int ShipVia FK
    decimal Freight
    string ShipCountry
    string ShipMethod
  }
  PRODUCT {
    int ProductID PK
    string ProductName
    int SupplierID FK
    int CategoryID FK
    string QuantityPerUnit
    decimal UnitPrice
    int UnitsInStock
    int UnitsOnOrder
    int ReorderLevel
    bool Discontinued
  }
  PRODUCTTAG {
    int ProductID PK, FK
    int TagID PK, FK
  }
  SHIPPER {
    int ShipperID PK
    string CompanyName
    string Phone
    datetime deleted_at
  }
  SUPPLIER {
    int SupplierID PK
    string CompanyName
    string ContactName
    string ContactTitle
    string Address
    string City
    string Region
    string PostalCode
    string Country
    string Phone
    string Fax
    string HomePage
  }
  TAG {
    int TagID PK
    string Label
  }
  EMPLOYEE |o--o{ EMPLOYEE : "ReportsTo"
  ORDER ||--o{ ORDERDETAIL : "OrderID"
  PRODUCT ||--o{ ORDERDETAIL : "ProductID"
  CUSTOMER ||--o{ ORDER : "CustomerID"
  EMPLOYEE |o--o{ ORDER : "EmployeeID"
  SHIPPER |o--o{ ORDER : "ShipVia"
  SUPPLIER |o--o{ PRODUCT : "SupplierID"
  CATEGORY |o--o{ PRODUCT : "CategoryID"
  PRODUCT ||--o{ PRODUCTTAG : "ProductID"
  TAG ||--o{ PRODUCTTAG : "TagID"
```

## UML class diagram: an order domain

```mermaid
classDiagram
  direction LR
  class Order {
    +String orderNo
    +Date orderDate
    +OrderStatus status
    +addLine(Product p, int qty) OrderLine
    +total() Money
  }
  class OrderLine {
    +int quantity
    +Money unitPrice
    +Decimal discount
    +subtotal() Money
  }
  class Product {
    +String name
    +Money unitPrice
    +bool discontinued
  }
  class Customer {
    +String companyName
    +String country
  }
  class OrderStatus {
    <<enumeration>>
    DRAFT
    PLACED
    SHIPPED
    CANCELLED
  }
  class PaymentMethod {
    <<interface>>
    +charge(Money amount) bool
  }
  class CardPayment
  class InvoicePayment
  Customer "1" --> "*" Order : places
  Order "1" *-- "1..*" OrderLine : contains
  OrderLine "*" --> "1" Product : refers to
  Order --> OrderStatus
  Order o-- PaymentMethod
  PaymentMethod <|.. CardPayment
  PaymentMethod <|.. InvoicePayment
```

## UML state diagram: order lifecycle

```mermaid
stateDiagram-v2
  [*] --> Draft
  Draft --> Placed : submit
  Draft --> [*] : discard
  Placed --> Paid : payment received
  Placed --> Cancelled : cancel
  state Fulfilment {
    [*] --> Picking
    Picking --> Packing
    Packing --> Shipped
  }
  Paid --> Fulfilment
  Fulfilment --> Delivered
  Delivered --> Returned : within 30 days
  Returned --> Refunded
  Cancelled --> [*]
  Refunded --> [*]
  Delivered --> [*]
```

## UML sequence diagram: checkout with retries

```mermaid
sequenceDiagram
  autonumber
  actor U as Shopper
  participant W as Web app
  participant A as API
  participant P as Payment gateway
  participant D as Database
  U->>W: Click "Pay"
  W->>A: POST /orders/42/pay
  A->>D: Lock order 42
  loop up to 3 tries
    A->>P: charge(card, 129.00)
    alt approved
      P-->>A: ok, txn id
    else declined
      P-->>A: declined
      A-->>W: 402 Payment required
    end
  end
  A->>D: Mark order paid
  Note over A,D: One transaction: payment and status commit together
  A-->>W: 200 OK
  W-->>U: Show receipt
```

## Gantt: release plan

```mermaid
gantt
  title Release 1.2
  dateFormat YYYY-MM-DD
  axisFormat %b %d
  tickInterval 1week
  section Design
    Spec            :done,    s1, 2026-11-02, 5d
    Review          :done,    s2, after s1, 3d
  section Build
    Backend         :active,  b1, 2026-11-12, 10d
    Frontend        :         b2, after s2, 12d
  section Ship
    QA              :         q1, after b1, 5d
    Release         :milestone, m1, after q1, 0d
```

## Mindmap: editor features

```mermaid
mindmap
  root((md-editor))
    Render
      Markdown
      Callouts
      Good view
    Diagrams
      Zoom & pan
      Focus
      Minimap
    Code
      Highlight
      Beautify
    Themes
      14 themes
      Dark mode
```

## More diagram types

Every chart below takes the same swatches: mermaid's colour scales are fed from them, and the rest are painted after drawing.

### User journey: checkout

```mermaid
journey
  title Checkout flow
  section Browse
    Find product: 5: Shopper
    Read reviews: 3: Shopper
  section Buy
    Add to cart: 4: Shopper
    Pay: 2: Shopper, Bank
  section After
    Track parcel: 3: Shopper
```

### Timeline: releases

```mermaid
timeline
  title Release history
  2024 : v0.1 viewer
  2025 : v0.5 editor : themes
  2026 : v0.10 diagrams : swatches
```

### Git graph: a feature and a hotfix

```mermaid
gitGraph
  commit
  branch feature
  checkout feature
  commit
  commit
  checkout main
  branch hotfix
  commit
  checkout main
  merge hotfix
  merge feature
  branch docs
  commit
```

### Quadrant chart: effort and impact

```mermaid
quadrantChart
  title Effort vs impact
  x-axis Low effort --> High effort
  y-axis Low impact --> High impact
  quadrant-1 Plan
  quadrant-2 Do now
  quadrant-3 Skip
  quadrant-4 Delegate
  Dark mode: [0.3, 0.8]
  Export PDF: [0.7, 0.75]
  Emoji picker: [0.2, 0.2]
  Sync: [0.8, 0.3]
```

### XY chart: monthly reviews

```mermaid
xychart-beta
  title "Monthly reviews"
  x-axis [Jan, Feb, Mar, Apr, May, Jun]
  y-axis "Reviews" 0 --> 100
  bar [30, 45, 60, 52, 70, 85]
  line [20, 35, 50, 60, 65, 80]
  line [10, 20, 25, 40, 55, 60]
```

### Kanban: this sprint

```mermaid
kanban
  todo[To do]
    t1[Write spec]
    t2[Sketch UI]
  doing[In progress]
    t3[Swatch painter]
  done[Done]
    t4[Release 0.11]
```

### Requirement diagram: render speed

```mermaid
requirementDiagram
  requirement fast_render {
    id: 1
    text: Render under 100 ms
    risk: medium
    verifymethod: test
  }
  element renderer {
    type: module
  }
  renderer - satisfies -> fast_render
```

### Block diagram: the pipeline

```mermaid
block-beta
  columns 3
  a["Parse"] b["Transform"] c["Render"]
  d["Theme"]:3
```

### Radar: editor scores

```mermaid
radar-beta
  title Editor scores
  axis speed["Speed"], themes["Themes"], diagrams["Diagrams"], export["Export"], a11y["Access"]
  curve md["md-editor"]{4, 5, 5, 3, 4}
  curve other["Other"]{3, 3, 2, 4, 3}
  max 5
```

### Treemap: bundle size

```mermaid
treemap-beta
"Bundle"
  "src"
    "render": 30
    "editor": 20
    "features": 45
  "css": 15
  "themes": 25
```

### Sankey: signups

```mermaid
sankey-beta
Visits,Signup,60
Visits,Bounce,40
Signup,Trial,45
Signup,Drop,15
Trial,Paid,25
```

### Packet: a TCP header

```mermaid
packet-beta
  0-15: "Source port"
  16-31: "Destination port"
  32-63: "Sequence number"
  64-95: "Ack number"
```

### Architecture: the app

```mermaid
architecture-beta
  group app(cloud)[App]
  service web(internet)[Web] in app
  service api(server)[API] in app
  service db(database)[DB] in app
  web:R --> L:api
  api:R --> L:db
```

### C4 context: the viewer

```mermaid
C4Context
  title Viewer context
  Person(user, "Reader")
  System(viewer, "md-editor", "Renders markdown")
  System_Ext(host, "Host app")
  Rel(user, viewer, "Reads")
  Rel(host, viewer, "Embeds")
```
