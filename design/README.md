# TAPA prototype

Open `index.html` in a browser. No build step. It needs internet for fonts, Tailwind and QR codes.
Riders, replies, payments, calls and SMS are simulated, and all people, plates, prices and venues are samples.

## Three lanes, kept apart
- **Ride**: passengers, parcels and Boda Wave. The priority is safety.
- **Shop**: groceries, fresh food, household goods, phones, clothes and more.
- **Business** (Restock): bars, lounges and restaurants. It has its own login, prices, money and chats.

Shoppers only see Ride and Shop. A link that crosses lanes says so.

## Prices and payment rules
Admin > Desks > **Products and prices** edits each shop product: name, price, old price, stock, and whether it is
paid before delivery, on delivery, or either. "Change many" does a whole category. **Business prices** does the same for venues.
A mixed cart is split into "pay now" and "pay when it arrives". Edits are saved in that browser only.
In the real app the server must work out every price; never trust one sent from the phone.

## Product photos
Admin and sellers add up to 4 photos to each product, plus sizes and colours that each have their own stock. A drawing shows until there is a photo. Seller photos wait for admin approval.
Photos are shrunk to 600 px and, in this prototype, stay only in that browser. The real app stores them in Supabase Storage or
similar. Use only photos you took, or that the brand or seller has given permission to use.

## How a shop order moves
Sellers keep the stock. TAPA controls the order, the delivery and the money.
1. The order is split by shop. Each shop sees only its own items and has 3 minutes (daily goods) or 10 to accept.
2. No answer or a refusal: daily goods move once to a backup shop at the same price. Anything else is refunded.
3. The shop ticks each item, takes a photo and seals the bag with a numbered tag. If an item is out, the buyer's own choice applies: ask, swap or leave out. A swap never costs more.
4. A TAPA rider checks each seal. A broken seal goes back to the shop. Next-day goods are dropped at a TAPA point first.
5. The buyer checks, pays if anything is owed, then gives the code. Only then are the shop and the rider paid.
6. A reported problem freezes the money until admin decides. Cash held by a rider has a limit.

Sellers can change stock themselves. New prices and products wait for admin approval. TAPA's share, delivery fees,
the extra pickup fee and the limits are all edited in admin. The shares, fees, times and balances here are samples.

## Bar orders
Bars choose from a full drinks list (type, brand, size, bottle or case) and see every price before ordering. Kegs, spirits,
mixers and ice go in one order with one delivery and one code. Prices lock when the order is sent. The rider and bar count
each line; anything short is credited at once, and returned empties give their deposit back. One bar order moves at a time.
Shoppers never see liquor. The usual order goes in with one tap, and busy nights and events bring a reminder.
Drinks and prices are samples, edited in Admin > Desks > Drinks and prices.

## Ratings
Only a buyer with a delivered order can rate, once per order: each item, each shop and the rider. A comment with a phone
number, a money request or abuse waits for admin.

## Admin staff and reports
Each login has a desk (safety, shop, money) and sees only that. The audit log keeps the person's name. This prototype has
no passwords, so it is not real security. The sales report is live for today; earlier days are samples.

## Low-stock taps for venues
Staff tap an item once for getting low, twice for nearly out, three times for finished. The manager sees it at once and
picks Order, Ask for a price, or Not now. Staff taps never order or charge anything. The distributor can be warned early,
and the owner gets an SMS after 10 minutes without an answer; both can be switched off. In this prototype the SMS is simulated.

## Venue location
A venue sets its pin, road, landmark, delivery gate, hours, receiver, backup receiver, gate photo and the biggest vehicle that fits. Riders and
distributors see the address only after accepting. TAPA Business screens show no registration or licence papers.
Alcohol sales still need a licence check, so do it privately when a venue joins.

## What is shared
- **Wallet**: Ride credit and Shop refunds, kept as separate balances. Business money is not in it.
- **Admin**: SOS, KYC, ledger, disputes, chat moderation and the audit log, with a desk for each lane.

## Messaging
| | Chats | Trip and order chat |
|---|---|---|
| Who | People and groups you choose | Only the people on that job |
| Opens | When you start one | When the rider or distributor accepts |
| Ends | Never | Trips lock 30 minutes after drop-off; orders lock on delivery |
| Rider sees your status or online time | Only if you both tapped Add to Chats | Never |

Chats is modelled on EchoStake messaging, rebuilt for this prototype; it does not use EchoStake's code.
Left out: video messages, VIP wallpapers, pool challenges and Jarvis.
Rules the real version must keep:
- A removed group member cannot rejoin, and the invite code changes.
- A blocked person's group messages are hidden live, in the list and in the unread count.
- A blocked person cannot edit an old message to reach you.

## Next step for a real app
1. Next.js + Tailwind for the app and Postgres (Supabase) for data.
2. Port EchoStake's chat service, adding `trip` and `order` as new conversation kinds. Do not reuse private
   chats for trips: that would make rider and passenger permanent contacts.
3. M-Pesa Daraja for payments, Mapbox for maps, a telecom provider for masked calls, SMS and USSD, and a TURN relay for in-app calls.
4. Before launch, get Kenyan legal advice on wallet and credit licensing, alcohol sales, data protection, eTIMS receipts and rider insurance.
