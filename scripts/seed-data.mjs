/**
 * Deterministic demo catalogue + review generator for Zomato Lite.
 * All review text is original and safe for public display.
 */

export const restaurantSeed = [
  {
    id: 1,
    name: 'Ludhiana Burrito',
    cuisine: 'Mexican · Wraps',
    area: 'Sector 32',
    city: 'Ludhiana',
    address: 'Booth 14, Sector 32 Market, Ludhiana',
    eta: '22–28 min',
    priceForTwo: 300,
    emoji: '🌯',
    accent: 'coral',
    tagline: 'Big, messy, desi-style burritos rolled fresh to order.',
    menu: [
      {
        id: 'signature-burritos',
        title: 'Signature Burritos',
        subtitle: 'Rolled fresh, packed tight',
        emoji: '🌯',
        items: [
          {
            id: 'butter-chicken-burrito',
            name: 'Butter Chicken Burrito',
            description: 'Charred chicken, makhani gravy, jeera rice & mint drizzle.',
            price: 269,
            veg: false,
            bestseller: true,
          },
          {
            id: 'paneer-tikka-burrito',
            name: 'Paneer Tikka Burrito',
            description: 'Smoky paneer, burnt onion, pudina chutney & laccha onions.',
            price: 239,
            veg: true,
            bestseller: true,
          },
          {
            id: 'amritsari-chole-burrito',
            name: 'Amritsari Chole Burrito',
            description: 'Slow-cooked chole, crisp kulcha bits, onion & tangy imli.',
            price: 199,
            veg: true,
          },
          {
            id: 'peri-peri-chicken-burrito',
            name: 'Peri Peri Chicken Burrito',
            description: 'Grilled chicken, peri mayo, peppers & cabbage slaw.',
            price: 279,
            veg: false,
            spicy: true,
          },
          {
            id: 'aloo-pyaz-burrito',
            name: 'Aloo Pyaz Burrito',
            description: 'Masala aloo, caramelised onion, green chilli & coriander.',
            price: 169,
            veg: true,
          },
        ],
      },
      {
        id: 'sides-snacks',
        title: 'Sides & Snacks',
        subtitle: 'For the table, or just you',
        emoji: '🍟',
        items: [
          {
            id: 'masala-fries',
            name: 'Masala Fries',
            description: 'Crisp fries tossed in chaat masala with garlic dip.',
            price: 129,
            veg: true,
          },
          {
            id: 'peri-peri-nachos',
            name: 'Peri Peri Nachos',
            description: 'Crunchy nachos, cheese sauce, jalapeños & peri dust.',
            price: 179,
            veg: true,
            spicy: true,
          },
          {
            id: 'tandoori-popcorn-chicken',
            name: 'Tandoori Popcorn Chicken',
            description: 'Crispy chicken bites with smoked tandoori mayo.',
            price: 199,
            veg: false,
          },
        ],
      },
      {
        id: 'sip-something',
        title: 'Sip Something',
        subtitle: 'Chilled, thick & made fresh',
        emoji: '🥤',
        items: [
          {
            id: 'mango-lassi',
            name: 'Mango Lassi',
            description: 'Thick, chilled and made with Ratnagiri alphonso pulp.',
            price: 109,
            veg: true,
            bestseller: true,
          },
          {
            id: 'masala-chaas',
            name: 'Masala Chaas',
            description: 'Spiced buttermilk with roasted jeera & curry leaf.',
            price: 69,
            veg: true,
          },
          {
            id: 'fresh-lime-soda',
            name: 'Fresh Lime Soda',
            description: 'Sweet, salted or mixed — pick your mood.',
            price: 79,
            veg: true,
          },
        ],
      },
      {
        id: 'sweet-finish',
        title: 'Sweet Finish',
        subtitle: 'One last good decision',
        emoji: '🍮',
        items: [
          {
            id: 'gulab-jamun-cheesecake',
            name: 'Gulab Jamun Cheesecake',
            description: 'Soft jamun centre, baked cheesecake, pistachio crumb.',
            price: 169,
            veg: true,
            bestseller: true,
          },
        ],
      },
    ],
    seed: {
      buckets: [4, 6, 12, 31, 75],
      spanDays: 150,
      verifiedRate: 0.68,
      uuidPrefix: '10000000-0000-4000-8000-',
      dishes: [
        'Butter Chicken Burrito',
        'Paneer Tikka Burrito',
        'Amritsari Chole Burrito',
        'Peri Peri Chicken Burrito',
        'Aloo Pyaz Burrito',
        'Masala Fries',
        'Mango Lassi',
        'Gulab Jamun Cheesecake',
      ],
    },
  },
  {
    id: 2,
    name: 'Amritsari Dhaba',
    cuisine: 'Punjabi · North Indian',
    area: 'Model Town',
    city: 'Ludhiana',
    address: 'Link Road, Model Town, Ludhiana',
    eta: '30–35 min',
    priceForTwo: 450,
    emoji: '🍛',
    accent: 'saffron',
    tagline: 'Ghar jaisa khaana with a proper dhaba wala swaad.',
    menu: [
      {
        id: 'dhaba-classics',
        title: 'Dhaba Classics',
        subtitle: 'Slow-cooked, served hot',
        emoji: '🍛',
        items: [
          {
            id: 'amritsari-kulcha-chole',
            name: 'Amritsari Kulcha with Chole',
            description: 'Crisp masala kulcha, buttery chole & onion salad.',
            price: 149,
            veg: true,
            bestseller: true,
          },
          {
            id: 'dal-makhani',
            name: 'Dal Makhani',
            description: 'Black urad dal simmered overnight with white butter.',
            price: 229,
            veg: true,
            bestseller: true,
          },
          {
            id: 'butter-chicken',
            name: 'Butter Chicken',
            description: 'Tandoori chicken in a silky tomato-makhani gravy.',
            price: 329,
            veg: false,
            bestseller: true,
          },
          {
            id: 'tandoori-roti',
            name: 'Tandoori Roti (2 pcs)',
            description: 'Fresh from the tandoor, brushed with desi ghee.',
            price: 49,
            veg: true,
          },
        ],
      },
      {
        id: 'rice-biryani',
        title: 'Rice & Biryani',
        subtitle: 'Long grain, big flavour',
        emoji: '🍚',
        items: [
          {
            id: 'amritsari-chicken-biryani',
            name: 'Amritsari Chicken Biryani',
            description: 'Dum-cooked basmati, saffron, mint & raita on the side.',
            price: 289,
            veg: false,
            spicy: true,
          },
          {
            id: 'jeera-pulao',
            name: 'Jeera Pulao',
            description: 'Fragrant cumin rice with fried onion & cashews.',
            price: 129,
            veg: true,
          },
        ],
      },
      {
        id: 'dhaba-sweets',
        title: 'Sweet Finish',
        subtitle: 'The proper dhaba ending',
        emoji: '🍮',
        items: [
          {
            id: 'phirni',
            name: 'Phirni',
            description: 'Chilled ground-rice pudding with saffron & almonds.',
            price: 99,
            veg: true,
          },
        ],
      },
    ],
    seed: {
      buckets: [1, 2, 6, 15, 40],
      spanDays: 130,
      verifiedRate: 0.72,
      uuidPrefix: '20000000-0000-4000-8000-',
      dishes: ['Amritsari Kulcha with Chole', 'Dal Makhani', 'Butter Chicken', 'Amritsari Chicken Biryani', 'Phirni'],
    },
  },
  {
    id: 3,
    name: 'Lassi Lane Café',
    cuisine: 'Café · Beverages',
    area: 'Sarabha Nagar',
    city: 'Ludhiana',
    address: 'Main Market, Sarabha Nagar, Ludhiana',
    eta: '18–24 min',
    priceForTwo: 250,
    emoji: '🥤',
    accent: 'mint',
    tagline: 'Thick lassis, strong coffee and easy café bites.',
    menu: [
      {
        id: 'signature-lassis',
        title: 'Signature Lassis',
        subtitle: 'Thick enough to need a spoon',
        emoji: '🥤',
        items: [
          {
            id: 'mango-lassi',
            name: 'Mango Lassi',
            description: 'Alphonso pulp, chilled curd & a pinch of cardamom.',
            price: 129,
            veg: true,
            bestseller: true,
          },
          {
            id: 'rose-falooda-lassi',
            name: 'Rose Falooda Lassi',
            description: 'Rose syrup, falooda sev, basil seeds & chopped nuts.',
            price: 149,
            veg: true,
          },
          {
            id: 'salted-lassi',
            name: 'Salted Lassi',
            description: 'Classic namkeen lassi with roasted jeera.',
            price: 79,
            veg: true,
          },
        ],
      },
      {
        id: 'cafe-bites',
        title: 'Café Bites',
        subtitle: 'Quick bites, made to order',
        emoji: '🥪',
        items: [
          {
            id: 'veg-club-sandwich',
            name: 'Veg Club Sandwich',
            description: 'Grilled triple-decker with mint chutney & cheese.',
            price: 159,
            veg: true,
          },
          {
            id: 'paneer-tikka-wrap',
            name: 'Paneer Tikka Wrap',
            description: 'Charred paneer, onion & pudina mayo in a soft wrap.',
            price: 179,
            veg: true,
            bestseller: true,
          },
          {
            id: 'masala-cheese-fries',
            name: 'Masala Cheese Fries',
            description: 'Fries loaded with cheese sauce & chaat masala.',
            price: 139,
            veg: true,
          },
        ],
      },
      {
        id: 'cold-brews',
        title: 'Cold Brews',
        subtitle: 'For the long afternoons',
        emoji: '☕',
        items: [
          {
            id: 'cold-coffee',
            name: 'Cold Coffee',
            description: 'Double-shot coffee blended thick with vanilla ice cream.',
            price: 129,
            veg: true,
            bestseller: true,
          },
        ],
      },
    ],
    seed: {
      buckets: [1, 2, 5, 12, 16],
      spanDays: 95,
      verifiedRate: 0.55,
      uuidPrefix: '30000000-0000-4000-8000-',
      dishes: ['Mango Lassi', 'Rose Falooda Lassi', 'Paneer Tikka Wrap', 'Cold Coffee', 'Veg Club Sandwich'],
    },
  },
  {
    id: 4,
    name: 'Sector 32 Chaat Corner',
    cuisine: 'Street Food · Chaat',
    area: 'Sector 32',
    city: 'Ludhiana',
    address: 'Shop 7, Sector 32 Market, Ludhiana',
    eta: '12–18 min',
    priceForTwo: 150,
    emoji: '🥟',
    accent: 'teal',
    tagline: "Crisp puris, tangy water and Ludhiana's favourite chaat stop.",
    menu: [
      {
        id: 'chaat-golgappe',
        title: 'Chaat & Golgappe',
        subtitle: 'Assemble, dunk, repeat',
        emoji: '🥟',
        items: [
          {
            id: 'pani-puri',
            name: 'Pani Puri (6 pcs)',
            description: 'Crisp puris with spicy pudina pani & sweet imli water.',
            price: 60,
            veg: true,
            bestseller: true,
          },
          {
            id: 'dahi-bhalla',
            name: 'Dahi Bhalla',
            description: 'Soft urad dal bhallas, whipped curd & tamarind chutney.',
            price: 90,
            veg: true,
          },
          {
            id: 'aloo-tikki-chaat',
            name: 'Aloo Tikki Chaat',
            description: 'Crisp potato tikkis, chole, curd, sev & chutneys.',
            price: 100,
            veg: true,
            bestseller: true,
          },
          {
            id: 'papdi-chaat',
            name: 'Papdi Chaat',
            description: 'Crunchy papdi, curd, chole, pomegranate & sev.',
            price: 90,
            veg: true,
          },
        ],
      },
      {
        id: 'rolls-snacks',
        title: 'Rolls & Snacks',
        subtitle: 'Hot off the tawa',
        emoji: '🌯',
        items: [
          {
            id: 'paneer-kathi-roll',
            name: 'Paneer Kathi Roll',
            description: 'Tawa-fried paneer, onions & green chutney in a flaky paratha.',
            price: 140,
            veg: true,
          },
          {
            id: 'chole-kulche',
            name: 'Chole Kulche',
            description: 'Masala chole with soft kulche, butter & chopped onion.',
            price: 110,
            veg: true,
            spicy: true,
          },
        ],
      },
      {
        id: 'sweet-corner',
        title: 'Sweet Corner',
        subtitle: 'Cool down after the spice',
        emoji: '🍨',
        items: [
          {
            id: 'rabri-falooda',
            name: 'Rabri Falooda',
            description: 'Chilled rabri, falooda sev, basil seeds & rose syrup.',
            price: 120,
            veg: true,
          },
        ],
      },
    ],
    seed: {
      buckets: [1, 2, 4, 8, 9],
      spanDays: 80,
      verifiedRate: 0.5,
      uuidPrefix: '40000000-0000-4000-8000-',
      dishes: ['Pani Puri', 'Aloo Tikki Chaat', 'Dahi Bhalla', 'Paneer Kathi Roll', 'Rabri Falooda'],
    },
  },
  {
    id: 5,
    name: 'Tandoori Trails',
    cuisine: 'Tandoori · Mughlai',
    area: 'Ferozepur Road',
    city: 'Ludhiana',
    address: 'Ground Floor, Ferozepur Road, Ludhiana',
    eta: '35–40 min',
    priceForTwo: 500,
    emoji: '🍢',
    accent: 'plum',
    tagline: "Smoky tandoor, slow curries — Ludhiana's newest table.",
    menu: [
      {
        id: 'from-the-tandoor',
        title: 'From the Tandoor',
        subtitle: 'Charred edges, juicy centres',
        emoji: '🍢',
        items: [
          {
            id: 'tandoori-chicken',
            name: 'Tandoori Chicken (Half)',
            description: 'Overnight yoghurt marinade, smoked over charcoal.',
            price: 349,
            veg: false,
            bestseller: true,
          },
          {
            id: 'malai-paneer-tikka',
            name: 'Malai Paneer Tikka',
            description: 'Creamy cardamom marinade, charred peppers & mint chutney.',
            price: 279,
            veg: true,
            bestseller: true,
          },
          {
            id: 'mutton-seekh-kebab',
            name: 'Mutton Seekh Kebab',
            description: 'Hand-minced mutton seekhs with roomali roti & onion.',
            price: 399,
            veg: false,
            spicy: true,
          },
        ],
      },
      {
        id: 'slow-curries',
        title: 'Slow Curries',
        subtitle: 'Simmered for hours',
        emoji: '🍛',
        items: [
          {
            id: 'butter-chicken',
            name: 'Butter Chicken',
            description: 'Tandoori chicken in a velvety tomato-butter gravy.',
            price: 359,
            veg: false,
          },
          {
            id: 'dal-makhani',
            name: 'Dal Makhani',
            description: 'Black lentils, overnight slow-cook, finished with cream.',
            price: 249,
            veg: true,
          },
        ],
      },
      {
        id: 'breads',
        title: 'Breads',
        subtitle: 'Fresh from the clay oven',
        emoji: '🫓',
        items: [
          {
            id: 'garlic-naan',
            name: 'Garlic Naan',
            description: 'Pillowy naan with roasted garlic & coriander butter.',
            price: 69,
            veg: true,
          },
          {
            id: 'laccha-paratha',
            name: 'Laccha Paratha',
            description: 'Flaky, layered whole-wheat paratha.',
            price: 59,
            veg: true,
          },
        ],
      },
    ],
    seed: {
      buckets: [0, 0, 0, 0, 0],
      spanDays: 0,
      verifiedRate: 0,
      uuidPrefix: '50000000-0000-4000-8000-',
      dishes: [],
    },
  },
];

const AUTHORS = [
  'Rohan Mehta', 'Meera Kapoor', 'Arjun Singh', 'Simran Kaur', 'Navjot Sidhu',
  'Gurpreet Grewal', 'Aanchal Bansal', 'Karan Malhotra', 'Priya Sharma', 'Harpreet Gill',
  'Sahil Arora', 'Ishita Verma', 'Manav Chopra', 'Jasmine Sandhu', 'Aditya Rao',
  'Riya Sethi', 'Tarun Bajaj', 'Neha Kwatra', 'Ekamjot Dhillon', 'Pooja Nair',
  'Vikram Bedi', 'Sanya Grover', 'Rahul Yadav', 'Kavya Iyer', 'Amrit Pal Singh',
  'Diya Khurana', 'Nikhil Jain', 'Shreya Dhingra', 'Angad Sodhi', 'Tanya Bhatia',
  'Aakash Gupta', 'Jaskaran Virk', 'Ritika Sood', 'Pranav Kohli', 'Muskaan Ahuja',
  'Devansh Rishi', 'Gauri Talwar', 'Yuvraj Sehgal', 'Nupur Chawla', 'Sameer Wadhwa',
  'Ayesha Khan', 'Harsh Vardhan', 'Lavanya Menon', 'Tejas Kulkarni', 'Bhavya Shah',
  'Omkar Joshi', 'Ananya Bose', 'Rishabh Sinha', 'Zoya Sheikh', 'Kabir Anand',
  'Mira Mathew', 'Farhan Qureshi', 'Sanjana Pillai', 'Vihaan Reddy', 'Nandini Deshmukh',
  'Aarav Bhatt', 'Palak Trivedi', 'Rehan Ali', 'Ishaan Kapoor', 'Aditi Mahajan',
];

const POSITIVE_COMMENTS = [
  'Ordered the {dish} and it was packed with flavour. Generous portion and it reached me piping hot.',
  "The {dish} is easily the best thing I've eaten in Ludhiana this month. Fresh, filling and worth every rupee.",
  "Took a chance on this place after reading reviews and I'm so glad I did. The {dish} was rich, messy and delicious.",
  'Delivery was quicker than promised and the packaging held up perfectly. {dish} tasted just like it did at the outlet.',
  "Big portions, bold flavours and a bill that didn't hurt. The {dish} is my new comfort meal.",
  'Every bite of the {dish} was fresh. Not oily at all, and the chutney on the side was a lovely touch.',
  'Finally a place that gets spice levels right. The {dish} had a proper kick without being overwhelming.',
  'Ordered for a family dinner and everyone went quiet after the first bite. {dish} was the clear winner.',
  'The filling in the {dish} was generous right to the last bite. No skimping, no soggy wrap.',
  'Warm food, neat box, quick delivery. The {dish} travelled really well and tasted fantastic.',
  'I have reordered the {dish} three times this week. That is how good it is.',
  'Great taste, fair price and zero fuss. The {dish} alone is worth ordering from here.',
  'My go-to order now. The {dish} is consistently good every single time, which is rare these days.',
  'Loved the {dish}! Smoky, spicy and fresh. The mint dip balanced everything beautifully.',
  'Was sceptical about ordering this for delivery, but it arrived intact and full of flavour. {dish} for the win.',
  'The {dish} was loaded, the base was soft and the chutney was tangy. Proper comfort food.',
  'Ordered on a rainy evening and it arrived hot. The {dish} hit the spot completely.',
  'You can taste the freshness in the {dish}. Nothing tasted reheated or heavy.',
  'My friends kept asking where I ordered the {dish} from. Ten out of ten from the whole table.',
  'Pocket-friendly, filling and fast. The {dish} is the best value meal in the area.',
  'The first bite of the {dish} told me this place takes its food seriously. Brilliant stuff.',
  'Late-night craving sorted. {dish} arrived in 20 minutes, still hot and absolutely delicious.',
  'Ordered the {dish} with a mango lassi and it was the perfect meal. Highly recommend.',
  'The balance of spices in the {dish} is spot on. Nothing overpowers, everything comes through.',
  'Have tried almost everything on the menu now and the {dish} is still my favourite. Quality has stayed consistent.',
  'Super fresh ingredients and just the right amount of sauce in the {dish}. No leakage, no mess.',
  "Even my fussy brother finished the {dish}, and he never finishes anything. That's the highest praise I can give.",
  'Quick, affordable and genuinely tasty. The {dish} is proof that simple food done well is unbeatable.',
  'Second order this week and the {dish} was just as good as the first time. Keep it up, team.',
  'The flavours in the {dish} took me straight back to a proper Amritsari street stall. Loved every bite.',
];

const FOUR_STAR_COMMENTS = [
  'The {dish} was really good. Docked a star only because the delivery took a little longer than shown.',
  'Good portion and fresh flavours in the {dish}. The packaging could be a bit tidier, but no complaints on taste.',
  'Solid food for the price. The {dish} was well made; wish the chutney portion was a little bigger.',
  "Tasty {dish} and quick service. It was a touch salty for me, but I'd order again.",
  'Ordered the {dish} for the first time. Good stuff, though I expected a bit more spice.',
  'The {dish} was satisfying and filling. It got slightly soggy by the time it arrived, but taste was on point.',
  'Enjoyed the {dish}. Everything was hot and fresh, just a small wait at the outlet.',
  'Pretty good {dish} at a fair price. A side dish was a little soft, but the main dish carried it.',
  "Happy with my order. {dish} had good flavour; the drink was a bit too sweet for my liking.",
  "Reliable weekday meal. The {dish} isn't mind-blowing but it's tasty, filling and easy on the pocket.",
  "Nice smoky flavour in the {dish}. I'd have liked a little more filling, but overall a good buy.",
  'The {dish} hit the spot. Delivery was smooth and the food was still warm. Will try more from the menu next time.',
  "Good taste and generous cheese. The {dish} got a little messy to eat, but that's half the fun.",
  'Almost perfect. The {dish} was delicious, just needed a touch more seasoning for me.',
  'Quick delivery and neat enough packaging. The {dish} was tasty, though the portion of dip was tiny.',
  "A dependable choice when I don't want to think about dinner. The {dish} is good, not exceptional.",
  'Liked the {dish}, especially the fresh onions and chutney. A little pricey for the size, maybe.',
  'Flavourful {dish} with a proper homemade feel. Would be five stars if it arrived a little hotter.',
  "First order from here and I'm mostly impressed. The {dish} was good; the dessert was the star.",
  'Good food, decent quantity. The {dish} was slightly oily for my taste but my friend loved it.',
];

const THREE_STAR_COMMENTS = [
  'The {dish} was okay — nothing wrong with it, nothing memorable either. Delivery was on time.',
  'Average experience. The {dish} had decent flavour but arrived lukewarm, which took away from it.',
  'It was fine for a quick meal. The {dish} needed more seasoning and the portion was just about enough.',
  'Mixed feelings. {dish} tasted good in parts, but the base was dry around the edges.',
  'Not bad, not great. The {dish} was a little bland compared to what the reviews promised.',
  'Delivery was quick, but the {dish} had gone a bit soggy. Flavours were okay overall.',
  'Decent quantity, average taste. The {dish} was quite oily and the chutney was watery.',
  "Middle of the road. I might try the {dish} again on a busy day, but it won't be my first choice.",
  'The {dish} was edible and filling, though it lacked the punch I was hoping for.',
  'Okay-ish. The first half of the {dish} was good, the second half felt heavy and dry.',
  "Neither here nor there. Packaging was fine and service was polite, but the {dish} didn't wow me.",
  'Expected more from the ratings. The {dish} was passable, though a bit light on the filling.',
];

const TWO_STAR_COMMENTS = [
  'Disappointing. The {dish} arrived cold and had turned soggy by the time it reached me.',
  'Too salty and oily for my liking. The {dish} was barely edible and the portion was small for the price.',
  'Late delivery and lukewarm food. The {dish} had dried out completely around the edges.',
  'Not what I expected. The {dish} was mostly filler with very little of the good stuff, and the packaging leaked.',
  'The {dish} was bland and the chutney tasted stale. Support took ages to respond too.',
  'Very small portion for what they charge. The {dish} tasted fine but I was still hungry afterwards.',
  'Ordered extra spicy and got something with zero heat. The {dish} was also soggy and lukewarm.',
  'Slow service and careless packing. Half the {dish} had spilled inside the bag.',
  "Wouldn't order the {dish} again. It was greasy, heavy and didn't taste fresh at all.",
  'Waited over an hour and the {dish} still arrived cold. Really disappointing for the price.',
];

const ONE_STAR_COMMENTS = [
  'Terrible experience. The {dish} arrived cold, soggy and leaking all over the bag. Never ordering again.',
  'Cold food, tiny portion and absolutely no flavour in the {dish}. Complete waste of money.',
  'Waited 70 minutes for the {dish} and it turned up cold and squashed. Support was not helpful either.',
  'The {dish} tasted stale and the packaging was torn. Avoid ordering from here on a busy night.',
  "Worst {dish} I've had in a long time. Dry, chewy and barely any filling. Really let down.",
  'The {dish} was cold, oily and over-salted, and it arrived almost an hour late. Very poor show.',
  'Everything about the {dish} was wrong — cold, soggy and late. Save your money.',
  'The base was soggy, the filling was cold and the portion was tiny. Very poor first impression.',
];

const POSITIVE_TAG_SETS = [
  ['Great Taste'],
  ['Great Taste', 'Fresh & Hot'],
  ['Great Taste', 'Good Value'],
  ['Fresh & Hot', 'Neat Packaging'],
  ['Good Value', 'Fast Service'],
  ['Great Taste', 'Neat Packaging', 'Good Value'],
  ['Fresh & Hot', 'Fast Service'],
  ['Great Taste', 'Fast Service'],
  ['Neat Packaging', 'Good Value'],
  ['Great Taste', 'Fresh & Hot', 'Neat Packaging'],
  [],
  ['Good Value'],
];

const FOUR_STAR_TAG_SETS = [
  ['Great Taste'],
  ['Great Taste', 'Good Value'],
  ['Fresh & Hot'],
  ['Good Value'],
  ['Great Taste', 'Neat Packaging'],
  ['Fast Service', 'Good Value'],
  ['Great Taste', 'Fresh & Hot'],
  ['Neat Packaging'],
  [],
];

const NEGATIVE_TAG_SETS = [
  ['Cold Food'],
  ['Cold Food', 'Delayed'],
  ['Small Portion', 'Good Value'],
  ['Too Spicy/Bland'],
  ['Delayed', 'Poor Packaging'],
  ['Cold Food', 'Poor Packaging'],
  ['Small Portion', 'Poor Packaging'],
  ['Too Spicy/Bland', 'Delayed'],
  ['Poor Packaging'],
  [],
];

const THREE_STAR_TAG_SETS = [
  ['Delayed'],
  ['Small Portion'],
  ['Too Spicy/Bland'],
  ['Poor Packaging'],
  [],
  ['Cold Food'],
  ['Delayed', 'Poor Packaging'],
];

const COMMENT_POOLS = {
  5: POSITIVE_COMMENTS,
  4: FOUR_STAR_COMMENTS,
  3: THREE_STAR_COMMENTS,
  2: TWO_STAR_COMMENTS,
  1: ONE_STAR_COMMENTS,
};

const TAG_POOLS = {
  5: POSITIVE_TAG_SETS,
  4: FOUR_STAR_TAG_SETS,
  3: THREE_STAR_TAG_SETS,
  2: NEGATIVE_TAG_SETS,
  1: NEGATIVE_TAG_SETS,
};

/** Small deterministic PRNG (mulberry32). */
function makeRandom(seed) {
  let state = seed >>> 0;
  return function random() {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(list, random) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function uuidFor(prefix, index, restaurantId) {
  const suffix = String(restaurantId * 10000 + index + 1).padStart(12, '0');
  return `${prefix}${suffix}`;
}

/**
 * Builds all seeded reviews for a restaurant using the rating buckets so the
 * aggregate matches the catalogue exactly.
 */
export function buildSeedReviews(restaurant, now = new Date()) {
  const { seed } = restaurant;
  const { buckets, spanDays, verifiedRate, uuidPrefix, dishes } = seed;
  const total = buckets.reduce((sum, count) => sum + count, 0);
  if (total === 0) return [];

  const random = makeRandom(restaurant.id * 7919 + 101);
  const ratings = shuffle(
    buckets.flatMap((count, bucketIndex) => Array.from({ length: count }, () => bucketIndex + 1)),
    random
  );
  const authors = shuffle(AUTHORS, random);

  const reviews = [];
  const ratingCursor = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  const usedDishIndex = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  const nowMs = now.getTime();
  const dayMs = 24 * 60 * 60 * 1000;

  for (let index = 0; index < total; index += 1) {
    const rating = ratings[index];
    const cursor = ratingCursor[rating];
    ratingCursor[rating] += 1;

    const pool = COMMENT_POOLS[rating];
    const template = pool[(cursor + restaurant.id * 3) % pool.length];
    const dish = dishes.length > 0
      ? dishes[(usedDishIndex[rating] + cursor + restaurant.id) % dishes.length]
      : 'meal';
    if (dishes.length > 0) usedDishIndex[rating] += 1;

    // Keep a few reviews tag-only (comment optional in the product).
    const isTagOnly = index > 2 && index % 19 === 0;
    let comment = isTagOnly ? null : template.replaceAll('{dish}', dish);

    // Every seventh review carries a longer, detailed note so the listing's
    // 160-character truncation + "Read more" affordance is exercised.
    if (comment && index % 7 === 3) {
      const extra = rating >= 4
        ? ' The portion was generous enough to share, the packaging kept everything neat and warm all the way home, and I would happily order it again on a busy night.'
        : ' The portion was smaller than I expected for the price, and it took far longer than the app promised. Hoping the kitchen tightens things up on busy evenings.';
      if (comment.length + 1 + extra.length <= 300) comment = `${comment}${extra}`;
    }

    const tagPool = TAG_POOLS[rating];
    let tags = tagPool[(cursor + restaurant.id) % tagPool.length];
    if (isTagOnly && tags.length === 0) tags = tagPool[0];
    tags = [...tags].slice(0, 3);

    const t = total === 1 ? 0 : index / (total - 1);
    const daysAgo = Math.pow(t, 1.08) * spanDays;
    const jitterMinutes = (index % 9) * 13 + (index % 5) * 7;
    // Offset so seeded reviews read as "2d ago" rather than "Just now" — the
    // newest slot is reserved for a review the diner just submitted.
    const createdAt = new Date(
      nowMs - daysAgo * dayMs - (36 * 60 + jitterMinutes) * 60 * 1000 - index * 1000
    );

    const helpfulBase = t * 22;
    const helpfulCount = Math.max(0, Math.round(helpfulBase + random() * 4 - 1.5));
    const isVerifiedOrder = random() < verifiedRate;
    const authorName = authors[(index + Math.floor(index / AUTHORS.length)) % authors.length];

    reviews.push({
      reviewId: uuidFor(uuidPrefix, index, restaurant.id),
      restaurantId: restaurant.id,
      authorName,
      rating,
      tags,
      comment,
      isVerifiedOrder,
      status: 'PUBLISHED',
      helpfulCount,
      createdAt,
    });
  }

  return reviews;
}
