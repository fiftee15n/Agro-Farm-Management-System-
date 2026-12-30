# Cow Farm Management System: Project Plan

**Status:** Version 4, made simple as the owner asked
**Date:** 30 December 2026

This is the owner's own record book. The owner writes something down only when it happens: a cow is bought, weighed, vaccinated, booked or sold, feed is bought, or a salary is paid. **Daily work such as feeding is not recorded**, because the workers do it every day anyway.

It is for your own farm first, then for other farm owners. Bangla first. It works without internet.

## 1. The five pages

| Page | What it holds |
|---|---|
| **হোম** | Cows on the farm, in the main shed, in quarantine, booked and sold. All money from one Eid to the next. Weights, vaccines and bookings that need attention. |
| **গরু** | One record for every cow, with a booking button beside each cow |
| **খরচ** | Feed bought in bulk, medicine and medical supplies, other expenses |
| **কর্মী** | Each worker's details and every salary paid, with the date |
| **সেটিংস** | Eid dates, farm name, how many kg are in one maund, log out |

## 2. A cow's record

| Part | Details |
|---|---|
| Buying | Tag number, price, weight, date, breed, seller, photo |
| Place | New cows start in quarantine. One button moves a cow to the main shed. |
| Weight | Once a month. One page lists every cow that is not weighed yet this month. |
| Medical | Vaccines and treatments with dates. One entry can cover all cows. The next date is optional and appears on the home page. |
| Feed routine | A note of what the cow gets now. It is not tracked. |
| Booking | Who booked it, phone, agreed price, advance |
| Sale | Price, weight, date, buyer |
| Death | Takes the cow out of the count and keeps its record |

## 3. How the money is counted

- A period runs **from the day after one Eid-ul-Adha to the next Eid-ul-Adha**. You can also choose this month only, or everything.
- **Total cost** = cows bought + feed + medical + salaries + other expenses.
- Buying prices and salaries are added by themselves. They are not written again as expenses.
- A salary counts on the day it was paid.
- A booking advance is not counted as income. The full price counts on the day of sale.
- The difference between sales and costs does not include the value of cows still on the farm, and the page says so.

## 4. Left out to keep it simple

Daily feeding, feed stock, attendance, task lists, milk, breeding, partners, price check, reports, slips and printed cards. They were built earlier and are kept in Git at commit `0b601ff`, so any of them can come back if you need it.

## 5. Questions for you

1. Should milk and breeding come back later as optional parts?
2. Are the Eid dates right? 28 May 2026 and 17 May 2027 are filled in, and can be changed in settings.
3. What will the app be called?
