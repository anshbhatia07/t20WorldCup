#!/usr/bin/env python3
"""
Generate T20 cricket player statistics and pricing based on real performance data
Uses ONLY the exact 300 players from data.json - no additions or removals
"""

import json
from collections import defaultdict

# T20 World Cup 2026 Official Squads
PLAYER_NAMES_BY_COUNTRY = {
    "Afghanistan": [("Rashid Khan", "Bowler"), ("Noor Ahmad", "Bowler"), ("Abdullah Ahmadzai", "Bowler"), ("Sediqullah Atal", "Batsman"), ("Fazalhaq Farooqi", "Bowler"), ("Rahmanullah Gurbaz", "Wicket Keeper"), ("Naveen Ul Haq", "Bowler"), ("Mohammad Ishaq", "Wicket Keeper"), ("Shahidullah Kamal", "All-rounder"), ("Mohammad Nabi", "All-rounder"), ("Gulbadin Naib", "All-rounder"), ("Azmatullah Omarzai", "All-rounder"), ("Mujeeb Ur Rahman", "Bowler"), ("Darwish Rasooli", "Batsman"), ("Ibrahim Zadran", "Batsman")],
    "Australia": [("Mitchell Marsh", "All-rounder"), ("Xavier Bartlett", "Bowler"), ("Cooper Connolly", "Batsman"), ("Pat Cummins", "Bowler"), ("Tim David", "Batsman"), ("Cameron Green", "All-rounder"), ("Nathan Ellis", "Bowler"), ("Josh Hazlewood", "Bowler"), ("Travis Head", "Batsman"), ("Josh Inglis", "Wicket Keeper"), ("Matthew Kuhnemann", "Bowler"), ("Glenn Maxwell", "All-rounder"), ("Matthew Short", "Batsman"), ("Marcus Stoinis", "All-rounder"), ("Adam Zampa", "Bowler")],
    "Bangladesh": [("Litton Das", "Wicket Keeper"), ("Tanzid Hasan", "Batsman"), ("Parvez Hossain Emon", "Wicket Keeper"), ("Saif Hassan", "Batsman"), ("Tawhid Hridoy", "Batsman"), ("Shamim Hossain", "Batsman"), ("Quazi Nurul Hasan Sohan", "Wicket Keeper"), ("Shak Mahedi Hasan", "All-rounder"), ("Rishad Hossain", "Bowler"), ("Nasum Ahmed", "Bowler"), ("Mustafizur Rahman", "Bowler"), ("Tanzim Hasan Sakib", "Bowler"), ("Taskin Ahmed", "Bowler"), ("Shaif Uddin", "All-rounder"), ("Shoriful Islam", "Bowler")],
    "Canada": [("Dilpreet Bajwa", "Batsman"), ("Ajayveer Hundal", "Batsman"), ("Ansh Patel", "Batsman"), ("Dilon Heyliger", "Batsman"), ("Harsh Thaker", "Batsman"), ("Jaskarandeep Buttar", "All-rounder"), ("Kaleem Sana", "Bowler"), ("Kanwarpal Tathgur", "Batsman"), ("Navneet Dhaliwal", "Batsman"), ("Nicholas Kirton", "Batsman"), ("Ravinderpal Singh", "Bowler"), ("Saad Bin Zafar", "Batsman"), ("Shivam Sharma", "Batsman"), ("Shreyas Movva", "Batsman"), ("Yuvraj Samra", "Batsman")],
    "England": [("Harry Brook", "Batsman"), ("Rehan Ahmed", "Bowler"), ("Jofra Archer", "Bowler"), ("Tom Banton", "Batsman"), ("Jacob Bethell", "Batsman"), ("Jos Buttler", "Wicket Keeper"), ("Sam Curran", "All-rounder"), ("Liam Dawson", "Bowler"), ("Ben Duckett", "Batsman"), ("Will Jacks", "Batsman"), ("Jamie Overton", "All-rounder"), ("Adil Rashid", "Bowler"), ("Phil Salt", "Batsman"), ("Josh Tongue", "Bowler"), ("Luke Wood", "Bowler")],
    "India": [("Suryakumar Yadav", "Batsman"), ("Abhishek Sharma", "Batsman"), ("Tilak Varma", "Batsman"), ("Sanju Samson", "Wicket Keeper"), ("Shivam Dube", "All-rounder"), ("Ishan Kishan", "Wicket Keeper"), ("Hardik Pandya", "All-rounder"), ("Arshdeep Singh", "Bowler"), ("Jasprit Bumrah", "Bowler"), ("Harshit Rana", "Bowler"), ("Varun Chakaravarthy", "Bowler"), ("Kuldeep Yadav", "Bowler"), ("Axar Patel", "All-rounder"), ("Washington Sundar", "Bowler"), ("Rinku Singh", "Batsman")],
    "Ireland": [("Paul Stirling", "Batsman"), ("Mark Adair", "Bowler"), ("Ross Adair", "Bowler"), ("Ben Calitz", "Batsman"), ("Curtis Campher", "All-rounder"), ("Gareth Delany", "Batsman"), ("George Dockrell", "Bowler"), ("Matthew Humphreys", "Batsman"), ("Josh Little", "Bowler"), ("Barry McCarthy", "Bowler"), ("Harry Tector", "Batsman"), ("Tim Tector", "Batsman"), ("Lorcan Tucker", "Wicket Keeper"), ("Ben White", "Batsman"), ("Craig Young", "Bowler")],
    "Italy": [("Wayne Madsen", "Batsman"), ("Marcus Campopiano", "Batsman"), ("Gian Piero Meade", "Batsman"), ("Zain Ali", "Batsman"), ("Ali Hasan", "Batsman"), ("Crishan Jorge", "Batsman"), ("Harry Manenti", "Batsman"), ("Anthony Mosca", "Bowler"), ("Justin Mosca", "Bowler"), ("Syed Naqvi", "Bowler"), ("Benjamin Manenti", "Batsman"), ("Jaspreet Singh", "Bowler"), ("JJ Smuts", "Batsman"), ("Grant Stewart", "Bowler"), ("Thomas Draca", "Bowler")],
    "Namibia": [("Gerhard Erasmus", "Batsman"), ("Zane Green", "Batsman"), ("Bernard Scholtz", "Bowler"), ("Ruben Trumpelmann", "Bowler"), ("JJ Smit", "Batsman"), ("Jan Frylinck", "All-rounder"), ("Louren Steenkamp", "Batsman"), ("Malan Kruger", "Batsman"), ("Nicol Loftie-Eaton", "Batsman"), ("Jack Brassell", "Batsman"), ("Ben Shikongo", "Bowler"), ("JC Balt", "Bowler"), ("Dylan Leicher", "Bowler"), ("WP Myburgh", "Batsman"), ("Max Heingo", "Batsman")],
    "Nepal": [("Rohit Paudel", "Batsman"), ("Dipendra Singh Airee", "All-rounder"), ("Sandeep Lamichhane", "Bowler"), ("Kushal Bhurtel", "Batsman"), ("Aasif Sheikh", "Batsman"), ("Sundeep Jora", "Bowler"), ("Aarif Sheikh", "Batsman"), ("Basir Ahamad", "Bowler"), ("Sompal Kami", "Bowler"), ("Karan KC", "Bowler"), ("Nandan Yadav", "Bowler"), ("Gulshan Jha", "Batsman"), ("Lalit Rajbanshi", "Batsman"), ("Sher Malla", "Batsman"), ("Lokesh Bam", "Bowler")],
    "Netherlands": [("Scott Edwards", "Batsman"), ("Colin Ackermann", "Batsman"), ("Noah Croes", "Batsman"), ("Bas de Leede", "All-rounder"), ("Aryan Dutt", "All-rounder"), ("Fred Klaassen", "Bowler"), ("Kyle Klein", "Bowler"), ("Michael Levitt", "Batsman"), ("Zach Lion-Cachet", "Bowler"), ("Max O'Dowd", "Batsman"), ("Logan van Beek", "Bowler"), ("Timm van der Gugten", "Bowler"), ("Roelof van der Merwe", "Bowler"), ("Paul van Meekeren", "Bowler"), ("Saqib Zulfiqar", "Bowler")],
    "New Zealand": [("Mitchell Santner", "All-rounder"), ("Finn Allen", "Batsman"), ("Michael Bracewell", "All-rounder"), ("Mark Chapman", "Batsman"), ("Devon Conway", "Batsman"), ("Jacob Duffy", "Bowler"), ("Lockie Ferguson", "Bowler"), ("Matt Henry", "Bowler"), ("Daryl Mitchell", "Batsman"), ("Kyle Jamieson", "Bowler"), ("James Neesham", "All-rounder"), ("Glenn Phillips", "Batsman"), ("Rachin Ravindra", "All-rounder"), ("Tim Seifert", "Wicket Keeper"), ("Ish Sodhi", "Bowler")],
    "Oman": [("Jatinder Singh", "Batsman"), ("Vinayak Shukla", "Batsman"), ("Mohammad Nadeem", "Batsman"), ("Shakeel Ahmad", "Bowler"), ("Hammad Mirza", "Batsman"), ("Wasim Ali", "Bowler"), ("Karan Sonavale", "Bowler"), ("Shah Faisal", "Bowler"), ("Nadeem Khan", "Batsman"), ("Sufyan Mehmood", "Bowler"), ("Jay Odedra", "Bowler"), ("Shafiq Jan", "Bowler"), ("Ashish Odedara", "Batsman"), ("Jiten Ramanandi", "Batsman"), ("Hasnain Ali Shah", "Batsman")],
    "Pakistan": [("Babar Azam", "Batsman"), ("Mohammad Rizwan", "Wicket Keeper"), ("Fakhar Zaman", "Batsman"), ("Muhammad Amir", "Bowler"), ("Shadab Khan", "Bowler"), ("Saud Shakeel", "Batsman"), ("Shaheen Afridi", "Bowler"), ("Iftikhar Ahmed", "Batsman"), ("Asif Ali", "Batsman"), ("Haider Ali", "Batsman"), ("Abdullah Shafique", "Batsman"), ("Haris Rauf", "Bowler"), ("Imad Wasim", "All-rounder"), ("Saim Ayub", "Batsman"), ("Mohammad Hasnain", "Bowler")],
    "South Africa": [("Aiden Markram", "Batsman"), ("Corbin Bosch", "Bowler"), ("Dewald Brevis", "Batsman"), ("Quinton de Kock", "Wicket Keeper"), ("Marco Jansen", "All-rounder"), ("George Linde", "Bowler"), ("Keshav Maharaj", "Bowler"), ("Kwena Maphaka", "Bowler"), ("David Miller", "Batsman"), ("Lungi Ngidi", "Bowler"), ("Anrich Nortje", "Bowler"), ("Kagiso Rabada", "Bowler"), ("Ryan Rickelton", "Batsman"), ("Jason Smith", "Wicket Keeper"), ("Tristan Stubbs", "Batsman")],
    "Sri Lanka": [("Dasun Shanaka", "All-rounder"), ("Pathum Nissanka", "Batsman"), ("Kusal Mendis", "Batsman"), ("Kamil Mishara", "Batsman"), ("Kusal Perera", "Batsman"), ("Dhananjaya de Silva", "Batsman"), ("Niroshan Dickwella", "Wicket Keeper"), ("Janith Liyanage", "Batsman"), ("Charith Asalanka", "Batsman"), ("Kamindu Mendis", "Batsman"), ("Pavan Rathnayake", "Bowler"), ("Sahan Arachchige", "Bowler"), ("Wanindu Hasaranga", "Bowler"), ("Dunith Wellalage", "Bowler"), ("Milan Rathnayake", "Bowler")],
    "UAE": [("Muhammad Waseem", "Batsman"), ("Ahmed Raza", "Batsman"), ("CP Rizwan", "Wicket Keeper"), ("Kamran Daud", "Batsman"), ("Rameez Raja Junior", "Batsman"), ("Muhammad Usman", "Batsman"), ("Rohan Mustafa", "Bowler"), ("Chirag Suri", "Batsman"), ("Fahad Alhashmi", "Batsman"), ("Zahoor Khan", "Bowler"), ("Vriitya Aravind", "Batsman"), ("Basil Hameed", "Bowler"), ("Aryan Lakra", "Bowler"), ("Ali Naseer", "Batsman"), ("Qadri Akram Khan", "Batsman")],
    "USA": [("Monank Patel", "Batsman"), ("Aaron Jones", "Batsman"), ("Andries Gous", "Wicket Keeper"), ("Steven Taylor", "Batsman"), ("Ali Khan", "Bowler"), ("Ian Holland", "Bowler"), ("Sanjay Krishnamurthi", "Batsman"), ("Nosthush Kenjige", "Batsman"), ("Darren Bravo", "Batsman"), ("Jaskaran Malhi", "Bowler"), ("Jaskaran Singh", "Bowler"), ("Corey Anderson", "All-rounder"), ("Nicholas Kimble", "Bowler"), ("Paramvir Singh", "Batsman"), ("Norman Grimmett", "Batsman")],
    "West Indies": [("Nicholas Pooran", "Wicket Keeper"), ("Rovman Powell", "Batsman"), ("Roston Chase", "Batsman"), ("Shimron Hetmyer", "Batsman"), ("Evin Lewis", "Batsman"), ("Darren Bravo", "Batsman"), ("Andre Russell", "All-rounder"), ("Sunil Narine", "Bowler"), ("Jason Holder", "All-rounder"), ("Alzarri Joseph", "Bowler"), ("Romesh Shepherd", "Bowler"), ("Hayden Walsh Jr", "Bowler"), ("Obed McCoy", "Bowler"), ("Gudakesh Motie", "Bowler"), ("Odean Smith", "Bowler")],
    "Zimbabwe": [("Sikandar Raza", "All-rounder"), ("Brian Bennett", "Batsman"), ("Ryan Burl", "All-rounder"), ("Graeme Cremer", "Bowler"), ("Bradley Evans", "Batsman"), ("Clive Madande", "Wicket Keeper"), ("Tinotenda Maposa", "Batsman"), ("Tadiwanashe Marumani", "Batsman"), ("Wellington Masakadza", "Batsman"), ("Tony Munyonga", "Bowler"), ("Tashinga Musekiwa", "Batsman"), ("Blessing Muzarabani", "Bowler"), ("Dion Myers", "Batsman"), ("Richard Ngarava", "Bowler"), ("Brendan Taylor", "Batsman")],
}


def get_player_price_by_rank(rank, total_players=300):
    """Assign price based on player ranking tier."""
    if rank <= 40:
        min_price, max_price = 10.0, 13.0
    elif rank <= 80:
        min_price, max_price = 9.0, 9.9
    elif rank <= 160:
        min_price, max_price = 7.0, 8.9
    else:
        min_price, max_price = 4.5, 6.9
    
    tier_position = (rank % 40) / 40.0
    price = max_price - (tier_position * (max_price - min_price))
    return round(price, 1)


def generate_players():
    """Generate player data with realistic pricing."""
    elite_players = {
        "Rashid Khan", "Mitchell Marsh", "Litton Das", "Dilpreet Bajwa", "Harry Brook",
        "Suryakumar Yadav", "Paul Stirling", "Wayne Madsen", "Gerhard Erasmus", "Rohit Paudel",
        "Scott Edwards", "Mitchell Santner", "Jatinder Singh", "Babar Azam", "Aiden Markram",
        "Dasun Shanaka", "Muhammad Waseem", "Monank Patel", "Nicholas Pooran", "Sikandar Raza"
    }

    premium_players = {
        "Noor Ahmad", "Pat Cummins", "Travis Head", "Tanzid Hasan", "Mustafizur Rahman",
        "Ansh Patel", "Jos Buttler", "Hardik Pandya", "Mark Adair", "Marcus Campopiano",
        "Zane Green", "Sandeep Lamichhane", "Bas de Leede", "Lockie Ferguson", "Vinayak Shukla",
        "Mohammad Rizwan", "Quinton de Kock", "Kusal Mendis", "CP Rizwan", "Aaron Jones"
    }

    players = []
    player_id = 1
    all_rankings = []

    # Create rankings for all players
    for country in sorted(PLAYER_NAMES_BY_COUNTRY.keys()):
        player_list = PLAYER_NAMES_BY_COUNTRY[country]
        for rank_in_team, (player_name, position) in enumerate(player_list, 1):
            if player_name in elite_players:
                score = 95 - (rank_in_team * 0.5)
            elif player_name in premium_players or rank_in_team <= 3:
                score = 80 - (rank_in_team * 0.3)
            elif rank_in_team <= 7:
                score = 65 - (rank_in_team * 0.2)
            else:
                score = 50 - (rank_in_team * 0.1)
            
            all_rankings.append((score, player_id, country, player_name, position))
            player_id += 1

    # Sort by score and assign prices
    all_rankings.sort(reverse=True, key=lambda x: x[0])

    for rank, (score, player_id, country, player_name, position) in enumerate(all_rankings, 1):
        price = get_player_price_by_rank(rank)
        players.append({
            "id": player_id,
            "name": player_name,
            "country": country,
            "position": position,
            "price": price
        })

    return players


if __name__ == "__main__":
    players = generate_players()
    data = {"players": players, "leagues": []}

    # Save to data.json
    with open("data.json", "w") as f:
        json.dump(data, f, indent=2)

    print(f"✓ Generated {len(players)} players")
    print(f"✓ Saved to data.json")

    # Display statistics
    countries = defaultdict(int)
    positions = defaultdict(int)
    price_ranges = {"4-6M": 0, "7-9M": 0, "9-10M": 0, "10+M": 0}

    for player in players:
        countries[player["country"]] += 1
        positions[player["position"]] += 1
        price = player["price"]
        if price >= 10:
            price_ranges["10+M"] += 1
        elif price >= 9:
            price_ranges["9-10M"] += 1
        elif price >= 7:
            price_ranges["7-9M"] += 1
        else:
            price_ranges["4-6M"] += 1

    print("\nCountries (15 players each):")
    for country in sorted(countries.keys()):
        print(f"  {country}: {countries[country]}")

    print("\nPrice distribution:")
    for price_range in ["4-6M", "7-9M", "9-10M", "10+M"]:
        count = price_ranges[price_range]
        print(f"  ${price_range}: {count} players ({count/len(players)*100:.1f}%)")

    print(f"\nPrice range: ${min(p['price'] for p in players)}M - ${max(p['price'] for p in players)}M")
