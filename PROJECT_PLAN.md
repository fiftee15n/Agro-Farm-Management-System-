# Cow Farm Management System: Project Plan

**Status:** Version 3, all screens built, backend and database next
**Date:** 30 December 2026
**Scope:** Cow farming only. Fattening first, with milking and breeding also included.

### Decisions confirmed by the owner

| Topic | Decision |
|---|---|
| Who it is for | Your own farm first, then sold to other farm owners |
| Country | Bangladesh first, other countries later |
| Language | Bangla first, English later |
| Who operates it | The farm owner, not the staff |
| Internet | Usually available, but offline entry is included in the first version |
| Priority | Fattening. Milking and breeding stay in the plan. |
| Weighing | You have a weighing scale. Tape estimates stay for other farms. |
| Partners | Profit sharing is included, but optional |

---

## 1. What we are building

A Bangla app that works on phone and computer. Every cow has a unique tag number attached to its body. The owner types that number and sees everything about the cow: where it came from, what it cost, what it eats, how it is growing, its treatments, its milk or breeding history, and its sale and profit.

**The app should answer these questions quickly:**

1. How many cows do I have, and in which category?
2. Is this cow gaining weight as it should?
3. How much have I spent on this cow so far?
4. If I sell it today, at what price do I make a profit?
5. Which cows will be ready for Eid-ul-Adha?
6. What needs doing today (vaccines, weighing, pregnancy checks, low feed)?
7. How much do I owe each worker this month?
8. Did the farm make or lose money this month?

---

## 2. Main design decisions

| Decision | Why |
|---|---|
| **The tag number is the search key, but not the hidden database ID.** | Tags fall off or break. A cow can get a new tag and keep its full history. A tag number is never reused, so old records never mix. |
| **Category and status are separate.** Category is fattening, milking or breeding. Status is active, sold, dead or culled. | A cow can move from breeding to milking, or from milking to fattening. Its history stays in one place. |
| **Feed is entered per shed or group, not per cow.** | Nobody can enter feed for 50 cows one by one every day. The app divides the group's feed between its cows. Individual entry is still possible. |
| **Weight is entered on weighing days. Daily gain is calculated.** | Weighing every cow every day is hard work, and daily readings move with feed and water in the stomach. Weighing every 15 or 30 days gives a more useful trend. |
| **The daily feed plan is saved once and confirmed each day.** | The owner taps "Fed as planned" and enters only what was different. If a day is missed, several days can be confirmed together. |
| **Money records are cancelled, not deleted.** | The owner can always see what changed and when. |
| **One person does all the entry.** | The owner is busy, so daily work should take only a few minutes. Forms are short and most fields are optional. |
| **Each farm's data is fully separate.** | Other farm owners will use the same system and must never see your data. |

---

## 3. Users and permissions

| User | Can do |
|---|---|
| **Farm owner** | Everything inside their own farm |
| **System admin (you, as the seller)** | Add and approve farms, set the package and expiry date, reset passwords, pause an account |

Farm workers have **no login**. They are kept as records for attendance, work and salary. The database will still allow roles, so a manager login can be added later if a bigger farm asks for it.

The admin screen shows account details such as farm name, cow count and expiry date. It does not show a customer's cow prices, salaries or profit.

---

## 4. MVP features

### 4.1 Cow register and tag number

**Recorded for every cow**

- Tag number (required, unique), photo, sex, breed, colour or marks
- Date of birth, or estimated age (teeth can be used to estimate)
- Category, shed or group, status
- Source: purchased or born on the farm

**If purchased:** date, seller name and phone, market or place, purchase weight, purchase price, transport cost, broker or market fee, other buying cost.

**If born here:** mother's tag, father or semen details, birth date, birth weight.

**Cow profile page:** one page with a summary at the top (age, current weight, daily gain, total cost, any warnings) and tabs for Weight, Feed, Health, Milk, Breeding, Costs and Timeline.

**Also included:** search by tag, filters, tag replacement with history, moving cows between sheds, and adding many cows from one purchase.

### 4.2 Fattening (main focus)

- **Batch (lot):** group cows bought together, for example "Eid 2027". See cost, growth and profit for the whole batch.
- Target sale weight and target sale date for each cow or batch
- Days on farm, total gain, daily gain
- Feed used per kg of gain, and cost per kg of gain
- **Eid planner:** days left until Eid, expected weight on that day, and which cows will miss the target. The Eid date can be edited because it depends on the moon.
- **Break-even price:** the lowest price that covers all costs, shown as a total and per kg
- **Price check:** type a buyer's offer and see the profit or loss immediately
- Estimated meat weight, using a percentage you can change
- "Ready to sell" list, and "not growing, consider selling" list
- Compare cows, breeds, markets and batches to see which gave the best profit
- **Cow card for buyers:** a page to print or share with photo, tag, weight, vaccines and treatment history. It does not show your cost.

### 4.3 Weight and growth

- Enter date, weight and method (scale or measuring tape)
- Weigh a whole shed from one list
- Growth chart, total gain and average daily gain
- Monthly gain comparison
- Warning when a cow loses weight or gains less than the target you set

**No scale?** The app can estimate weight from chest girth and body length. Tape weights are marked "estimated" because the error can be large, so they should not decide a sale price.

### 4.4 Feed

- Feed items such as straw, green grass, silage, bran, oil cake, urea-molasses-straw (UMS), ready feed, salt and minerals
- Mixed feed recipes, with cost per kg calculated from the ingredients
- Feed purchases with supplier, quantity and price
- Feed plan for each group: which feed, how many kg per cow, how many times a day
- Daily confirmation, which reduces the stock automatically
- Low-stock warning
- Feed cost per cow, per group and per month

### 4.5 Health and treatment

**Treatment record:** date, sickness or signs, diagnosis, medicine, dose, how it was given, number of days, vet's name, cost, result, next check date.

**Vaccines and deworming**

- Record for one cow or a whole group
- Next due date and reminder
- Starter list to be confirmed by your vet: foot-and-mouth (FMD), anthrax, black quarter, haemorrhagic septicaemia, lumpy skin disease

> The app will not fix vaccine dates by itself. I could not find an official Bangladesh schedule online, so your vet or Upazila livestock office must confirm the dates before launch. Each farm can edit its own schedule.

**Medicine waiting period (safety):** After some medicines, milk and meat must not be sold for a set time. The owner enters the period from the medicine label or vet. The app then shows **"Do not sell milk"** or **"Do not sell for meat"** until the date passes, and warns if someone tries to record a sale.

**Death record:** date, cause, estimated loss, photo.

### 4.6 Milking cows

- Morning and evening milk per cow
- Fast entry list for all milking cows
- Lactation number, calving date, days in milk, dry-off date
- Daily, monthly and full-lactation totals, with chart
- Warning when a cow's milk drops suddenly, which can be an early sign of sickness
- Milk use: sold, given to calves, used at home, wasted
- Milk sales with customer, litres, price, paid and due

### 4.7 Breeding cows

- Heat date and signs
- Service date, natural or artificial insemination (AI), bull or semen details, technician, cost
- Pregnancy check date and result
- Expected calving date (about 283 days after service)
- Calving record: date, easy or difficult, calf sex and weight, problems
- The calf is added to the cow register and linked to its mother
- Abortion or failed pregnancy record
- Numbers shown: services per pregnancy, days from calving to next pregnancy, time between calvings

**Automatic reminders (all editable)**

| Event | Default reminder |
|---|---|
| Watch for next heat | 18 to 24 days after heat or service |
| Pregnancy check | 45 to 60 days after service |
| Stop milking (dry off) | 60 days before expected calving |
| Prepare for calving | 14 days before expected calving |
| No heat seen | 60 days after calving |

### 4.8 Sale and delivery

- Sale place: farm, cattle market (haat), or online
- Sale of one cow or many cows to one buyer
- Sale date, buyer name and phone, delivery weight, price per kg or fixed price
- Delivery cost, broker or market fee
- Payment received, amount due, later payments
- Printable sale receipt
- Final profit or loss for the cow
- Cow moves to "Sold" and its history stays available

### 4.8.1 Partner profit share (optional)

Turned off by default. A farm without partners never sees these screens.

- Partner name, phone and money invested, with date
- Share percentage for one cow, one batch or the whole farm
- When a cow is sold, each partner's share is calculated from the **final profit after all costs**
- Payments made to each partner, and the amount still due
- Printable partner statement
- A loss is shared by the same percentage, unless you set a different rule

**Example:** with a profit of 25,200 and a partner share of 40%, the partner gets 10,080 and you keep 15,120. Money the partner invested is returned separately and is not counted as profit.

### 4.9 Staff and salary

The owner keeps these records. Workers do not use the app.

- **Information:** name, photo, phone, address, ID number, emergency contact, joining date, job, monthly or daily pay
- **Attendance:** present, absent, half day, leave
- **Work:** note each worker's duties and mark tasks done
- Mark everyone present with one tap, then change only the exceptions
- **Salary:** the monthly sheet is calculated automatically

```
Salary to pay = basic pay + overtime + bonus - absence deduction - advance recovered
```

- Advances, part payments, amount due and full payment history
- Printable salary slip

### 4.10 Expenses, income and stock

- Expenses: rent, electricity, water, repair, equipment, transport, vet and others
- Income: cow sales, milk sales, cow dung (manure) sales and others
- Stock for feed and medicine, with medicine expiry dates
- Supplier and customer list with dues

### 4.11 Dashboard, reminders and reports

**Dashboard:** cow count by category, today's tasks, sick cows, today's milk, low stock, slow-growing cows, this month's income and expense, dues.

**Reports:** cow history, growth, feed use, treatment and vaccine, milk, breeding, salary, sales, profit per cow, monthly farm profit. Reports can be printed or exported to Excel.

### 4.12 Bangla and local use

- All screens, reminders, receipts and reports are in Bangla
- Numbers display in Bangla digits. Typing works with both ১২৩ and 123.
- Money in taka with local commas, for example ৳১,৩১,০০০
- Weight in kg, with maund (মণ) shown beside it. The app uses 1 maund = 40 kg unless you change it.
- Chest girth can be entered in inches
- Language, currency, units and vaccine list are settings, so another country can be added later

### 4.13 Offline entry

**Works without internet**

- Open the app, search a tag and view cow details already saved on the phone
- Add a cow, weight, feed, treatment, milk, breeding, attendance, expense and sale

**Needs internet**

- First login, salary payment, account settings, large reports and Excel export

**How it works**

1. The entry is saved on the phone and marked "Waiting to send".
2. When internet returns and the app is open, it is sent automatically.
3. The screen always shows how many entries are waiting.
4. If two phones changed the same thing, or used the same tag, the app asks the owner which is correct. It does not silently delete either one.

**Limit to know about:** entries that are not yet sent exist only on that phone. iPhones may also clear saved data if the app is unused for some time. The app will remind the owner to connect when entries are waiting.

### 4.14 Selling to other farms

- Farm registration with phone number
- Separate data for every farm
- Free trial, package and expiry date
- You record customer payments and activate accounts by hand at first
- When a package expires, the farm can still view and export its data but cannot add new records

---

## 5. How it works day to day

| When | What the owner does | What the app does |
|---|---|---|
| **Cow bought** | Attach the tag, enter weight, price and photo, choose category and shed | Starts the cost record and reminders |
| **Every day** | Mark attendance, confirm feed, enter milk if any | Updates stock, cost and milk totals |
| **Cow looks sick** | Search the tag, report the problem, add treatment | Adds cost, reminder and sale warning |
| **Every 15 or 30 days** | Weigh the shed | Updates growth and flags slow cows |
| **Before Eid** | Open the Eid planner, check weights and buyer offers | Shows expected weight, break-even price and profit |
| **Month end** | Check attendance and pay salaries | Creates the salary sheet and monthly profit |
| **Cow sold** | Enter delivery weight, price and buyer | Shows final profit and closes the record |

---

## 6. Calculations

```
Daily gain          = (current weight - earlier weight) / days between
Total cow cost      = purchase + buying costs + feed + treatment + breeding + shared cost
Cost per kg gained  = (feed + treatment + shared cost) / kg gained
Break-even price/kg = total cow cost / current weight
Cow profit          = sale price + milk income - selling costs - total cow cost
```

**Shared cost** means salary, rent, electricity and similar. Each month it is divided between cows by the number of days each cow was on the farm. Reports show profit **before** and **after** shared cost.

**Example: one fattening cow** (sample numbers in taka, not market prices)

| Item | Amount |
|---|---:|
| Purchase, 200 kg | 1,00,000 |
| Transport | 2,000 |
| Feed, 120 days × 180 | 21,600 |
| Treatment | 1,400 |
| Shared cost, 120 days × 50 | 6,000 |
| **Total cost** | **1,31,000** |
| Sale, 284 kg × 550 | 1,56,200 |
| **Profit** | **25,200** |

Daily gain is 84 kg ÷ 120 days = **0.70 kg**. Cost per kg gained is 29,000 ÷ 84 = **345**. Break-even price is 1,31,000 ÷ 284 = **461 per kg**.

**To avoid counting feed twice:** buying feed adds to stock. It becomes a cow cost only when it is fed. Cash paid and profit are shown as separate reports.

---

## 7. Not in the MVP

| Later feature | Reason to wait |
|---|---|
| English screens | Planned after Bangla. The text will already be stored separately. |
| Automatic bKash, Nagad or card payment | Needs a merchant account. Manual activation is enough for the first customers. |
| SMS or WhatsApp alerts | Has a running cost. The MVP shows reminders inside the app. |
| Manager or worker login | You said the owner will operate it |
| QR or RFID tags | You chose manual tag matching. Can be added without changing the data. |
| Google Play app | The web app can be added to the phone's home screen first |
| Automatic scale or milk machine connection | Depends on the equipment |

---

## 8. Technical plan

| Part | Choice | Reason |
|---|---|---|
| App | React with TypeScript (Vite), installable web app | Opens and works without internet. Can be packaged for Google Play later. |
| Phone storage | IndexedDB, using Dexie | Holds cow records and waiting entries |
| Server | Node.js with TypeScript (Fastify) | Same language as the app |
| Database | PostgreSQL with plain SQL files | Reliable for linked records and money. During development it runs embedded (PGlite), so nothing needs installing. |
| Design | Tailwind CSS with a clear Bangla font. Sky-to-stone fade, flat white rounded panels, deep green and lime, and our own smooth 3D farm pictures. | Based on the reference site you chose (roofinch.vercel.app), with original artwork |
| Login | Phone number and password | Familiar in Bangladesh |
| Photos | Cloud file storage, compressed on the phone | Saves mobile data |
| Hosting | Cloud server with daily backup | Access from anywhere |

This replaces the Next.js choice in version 1, because offline entry is now required and this setup handles it more simply.

**Rules for development**

- Every record carries a farm ID. The server checks it on every request, and automated tests confirm one farm cannot open another farm's data.
- Records created on the phone get their own unique ID, so sending twice never creates duplicates.
- Money is stored in whole poisha and weight in whole grams, so there are no rounding errors.
- Every important change stores who did it and when.
- All screen text is kept in language files.

**Main data tables**

| Area | Tables |
|---|---|
| Farm | farms, users, sheds, settings, audit_log |
| Selling | packages, subscriptions, subscription_payments |
| Offline | sync_log |
| Cows | cows, batches, tag_history, category_history, shed_history, purchases, weights |
| Feed and stock | items, stock_movements, feed_plans, feed_records |
| Health | treatments, medicines_given, vaccinations, deaths |
| Milk | lactations, milk_records, milk_sales |
| Breeding | heats, services, pregnancy_checks, calvings |
| Staff | staff, attendance, tasks, advances, salaries, salary_payments |
| Partners | partners, partner_investments, partner_shares, partner_payments |
| Money | contacts, expenses, income, cow_sales, payments |
| Reminders | reminders |

---

## 9. Development order

Each phase ends with something you can open and test.

> The build order is now in [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md): all screens first, then backend and database, then going online. The table below shows the features grouped by phase.

| Phase | Work | Finished when |
|---|---|---|
| **1. Base** ✅ | Setup, Bangla screens, login, farm separation, offline saving and sending | An entry made in flight mode reaches the server after reconnecting |
| **2. Cows and weight** | Register, tags, batches, purchase, profile, weight, growth chart | You can find a cow by tag and see its daily gain |
| **3. Feed and health** | Stock, feed plans, daily feeding, treatment, vaccines, reminders | Stock drops after feeding and cow cost is correct |
| **4. Fattening and sale** | Eid planner, break-even, price check, sale, payments, expenses, profit, optional partner share | The example in section 6 gives the same result in the app |
| **→ Start using it on your farm** | Real fattening cows, real entries | You find problems while we build the rest |
| **5. Staff** | Information, attendance, duties, advances, salary | One full month's salary is correct |
| **6. Milk and breeding** | Milk, lactation, breeding, calving, calves | A cow can go from service to calving to milking |
| **7. Dashboard and reports** | Dashboard, reports, export, backup and restore test | You can check the whole farm from one screen |
| **8. Ready to sell** | Registration, packages, admin screen, trial with 3 to 5 other farms | Another owner can use it without your help |

**Eid timing:** Eid-ul-Adha 2027 is expected around 16 to 17 May 2027, depending on the moon, about four and a half months away. Phases 1 to 4 come first so you can use the app for this Eid season.

---

## 10. Competition

Similar apps already exist in Bangladesh, so selling will need a clear advantage.

| App | What its page says |
|---|---|
| [Hamba](https://play.google.com/store/apps/details?id=com.ringkubd.hamba) | Dairy and cattle, works offline, Bangla and English, free |
| [AmiFarmer](https://amifarmer.com/) | Cattle and other livestock, ৳299 a month or ৳3,229 a year |
| [Khamar](https://play.google.com/store/apps/details?id=com.teamzlab.khamar) | Dairy, beef and goats, free for small farms |
| [My Farm BD](https://www.myfarmbd.com/) | Cattle, poultry and fish, free at the start |

These are the sellers' own claims and I have not tested the apps.

**What this means:** Bangla, offline use and basic records are not enough to stand out. I suggest we focus on **fattening profit**: the Eid planner, break-even price, price check, batch comparison and buyer's cow card. Try two or three of these apps for a week and note what annoys you. That will improve this plan.

---

## 11. Risks and open questions

| Risk | How we reduce it |
|---|---|
| Owner is too busy to enter data | Group entry, one-tap confirmation, catching up on missed days |
| Phone lost before entries are sent | Clear "waiting to send" count and reminders |
| Wrong tag number typed | Show the cow's photo and details before saving |
| Unusual weight or price typed | Warn when a number is far from the last one |
| Wrong medicine or vaccine information | Vet confirms it. The app only records and reminds. |
| One farm sees another farm's data | Server checks and automated tests |
| Data loss | Daily backup, with a restore test before launch |
| Free competitors | Focus on fattening profit, and test with real farms before setting a price |

**Open questions.** None of these stops phase 1. The suggested answer is used if you do not reply.

| # | Question | Used if no answer | Needed by |
|---|---|---|---|
| 1 | How many cows and workers do you have now? | Up to 500 cows per farm | Phase 2 |
| 2 | Do you already use a tag format? | Any number or text, no category in it | Phase 2 |
| 3 | Is 1 maund 40 kg in your market? | 40 kg | Phase 2 |
| 4 | Do you have old records in Excel or on paper? | Start fresh | Phase 2 |
| 5 | Do partners also share losses, and by the same percentage? | Yes, same percentage | Phase 4 |
| 6 | Do you sell by live weight, fixed price, or both? | Both | Phase 4 |
| 7 | Are workers paid monthly, daily, or both? How is absence deducted? | Both, deducted per day | Phase 5 |
| 8 | What will the app be called, and what will it cost? | Decide after the farm trial | Phase 8 |

---

## 12. Research used

- Weight and fattening: [Penn State, benefits of weighing cattle](https://extension.psu.edu/benefits-of-weighing-beef-cattle), [Univ. of Florida, weight record](https://blogs.ifas.ufl.edu/jacksonco/files/2014/10/Beef-Project-Weight-Record.pdf), [Univ. of Nebraska, G2095](https://extensionpubs.unl.edu/publication/g2095/na/html/view)
- Weight by tape: [Zebu cattle heart-girth study](https://pmc.ncbi.nlm.nih.gov/articles/PMC3552367), [Vikaspedia, estimating body weight](https://en.vikaspedia.in/viewcontent/agriculture/livestock/veterinary-and-animal-sciences/estimating-livestock-body-weight?lgn=en)
- Milk and breeding records: [Univ. of Tennessee, W969](https://utia.tennessee.edu/publications/wp-content/uploads/sites/269/2023/10/W969.pdf), [MSD Vet Manual, dairy productivity](https://www.msdvetmanual.com/en-au/management-and-nutrition/health-management-interaction-dairy-cattle/animal-and-herd-productivity-in-dairy-cattle)
- Treatment and waiting periods: [FDA, drug treatment records](https://www.fda.gov/animal-veterinary/animal-health-literacy/adequate-drug-treatment-records-help-ensure-food-safety), [Minnesota, treatment record template](https://www.mda.state.mn.us/sites/default/files/inline-files/Template-Daily-Treatment-Record-INDIVIDUAL-7.2020_0.pdf)
- Vaccines: [NDDB India, vaccination schedule](https://www.dairyknowledge.in/node/1953). This is India's schedule and does not cover lumpy skin disease, so it is a reference only.
- Bangladesh fattening: [Rajbari small-scale fattening study](https://ageconsearch.umn.edu/record/209042/files/8756-31998-1-PB.pdf), [southwest coast survey](https://banglajol.info/index.php/RALF/article/view/84189/54871), [review of beef production](https://agris.fao.org/search/en/records/64723e4d2c1d629bc978e842)
- Offline storage on iPhone: [Apple developer forum](https://developer.apple.com/forums/thread/710157)

The research was done from search summaries of these pages. The breeding reminder days, the 283-day pregnancy length, the 40 kg maund and the expected Eid date come from general knowledge. Please have your vet confirm the breeding numbers.
