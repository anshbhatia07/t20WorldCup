#!/usr/bin/env python3
"""
Generate player data with realistic pricing
Prices vary from 4M to 15M with majority in 6-10M range
"""

import json
import random

# Player names database
PLAYERS_DB = {
    "Afghanistan": [
        "Rashid Khan", "Noor Ahmad", "Abdullah Ahmadzai", "Sediqullah Atal",
        "Fazalhaq Farooqi", "Rahmanullah Gurbaz", "Naveen Ul Haq", "Mohammad Ishaq",
        "Shahidullah Kamal", "Mohammad Nabi", "Gulbadin Naib", "Azmatullah Omarzai",
        "Mujeeb Ur Rahman", "Darwish Rasooli", "Ibrahim Zadran"
    ],
    "Australia": [
        "Mitchell Marsh", "Xavier Bartlett", "Cooper Connolly", "Pat Cummins",
        "Tim David", "Cameron Green", "Nathan Ellis", "Josh Hazlewood",
        "Travis Head", "Josh Inglis", "Matthew Kuhnemann", "Glenn Maxwell",
        "Matthew Short", "Marcus Stoinis", "Adam Zampa"
    ],
    "Bangladesh": [
        "Litton Das", "Tanzid Hasan", "Parvez Hossain Emon", "Saif Hassan",
        "Tawhid Hridoy", "Shamim Hossain", "Quazi Nurul Hasan Sohan", "Shak Mahedi Hasan",
        "Rishad Hossain", "Nasum Ahmed", "Mustafizur Rahman", "Tanzim Hasan Sakib",
        "Taskin Ahmed", "Shaif Uddin", "Shoriful Islam"
    ],
    "Canada": [
        "Dilpreet Bajwa", "Ajayveer Hundal", "Ansh Patel", "Aaron Johnson",
        "Simran Singh", "Dani Bhairo", "Pinder Nagra", "Nikhil Sharma",
        "Junaid Siddiqui", "Nicholas Kirton", "Rishil Patel", "Brandon Zaitchuk",
        "Yannic Cariah", "Rizwan Cheema", "Ravinderpal Singh"
    ],
    "England": [
        "Harry Brook", "Jofra Archer", "Pat Brown", "Jos Buttler",
        "Sam Curran", "Tom Curran", "Ben Duckett", "Phil Salt",
        "Liam Livingstone", "Adil Rashid", "Mark Wood", "Reece Topley",
        "Tymal Mills", "Dan Mousley", "Jamie Overton"
    ],
    "India": [
        "Virat Kohli", "Rohit Sharma", "Jasprit Bumrah", "Hardik Pandya",
        "Ravindra Jadeja", "Suryakumar Yadav", "Rishabh Pant", "KL Rahul",
        "Axar Patel", "Mohammed Siraj", "Arjun Tendulkar", "Ishan Kishan",
        "Kuldeep Yadav", "Yuzvendra Chahal", "Shivam Dube"
    ],
    "Ireland": [
        "Paul Stirling", "Harry Tector", "Lorcan Tucker", "Andy McBrine",
        "Mark Adair", "Craig Young", "Barry McCarthy", "Gareth Delany",
        "Jamie Grassi", "Neal Doherty", "George Dockrell", "Stephen Doheny",
        "Cathy Tector", "Kevin O'Brien", "Campher"
    ],
    "Italy": [
        "Simone Giacco", "Alessandro Coppola", "Riccardo Rossouw", "Varun Chopra",
        "Arun Asthana", "Ayan Khan", "Aditya Sarvate", "Gian Marco Visini",
        "Giacomo Guidi", "Gian Marco Cannizzaro", "Milan Sharma", "Waqar Malik",
        "Kami Wasi", "Aaryan Bhandari", "Ishan Malhotra"
    ],
    "Namibia": [
        "Gerhard Erasmus", "Zane Green", "David Wiese", "Pierre Joubert",
        "Divan la Cock", "Arno Jacobs", "Ruben Trumpelmann", "JJ Smit",
        "Bernard Scholtz", "Eben van Dalsen", "Janneman Malan", "Nicol Loftie-Eaton",
        "Heino Kuhn", "Jan Nicol Loftie-Eaton", "Grant Mokoena"
    ],
    "Nepal": [
        "Rohit Paudel", "Deepak Dhapola", "Kushal Malla", "Sandeep Lamichhane",
        "Abinash Bohara", "Sompal Kami", "Gulsan Jha", "Karan KC",
        "Dipendra Singh Airee", "Bishal Rawal", "Arjun Kunal", "Pratis GC",
        "Anil Sah", "Ravi Bopara", "Sharad Vesawkar"
    ],
    "Netherlands": [
        "Sybrand Engelbrecht", "Tim Pringle", "Max O'Dowd", "Vikram Singh",
        "Philippe Meertens", "Bas de Leede", "Teja Nidamanuri", "Roelof van der Merwe",
        "Logan van Beek", "Ryan Klein", "Pieter Seelaar", "Clayton Floyd",
        "Seelaar", "Scott Edwards", "Paul van Meekeren"
    ],
    "New Zealand": [
        "Kane Williamson", "Trent Boult", "Martin Guptill", "Daryl Mitchell",
        "Devon Conway", "Glenn Phillips", "Lockie Ferguson", "Mitchell Santner",
        "Tim Murtry", "Henry Nicholls", "Blair Tickner", "Dane Cleaver",
        "Michael Bracewell", "Will Young", "Nathan Frylinck"
    ],
    "Oman": [
        "Jatinder Singh", "Aqib Ilyas", "Suraj Kumar", "Zain ul Abidin",
        "Kaleemullah", "Bilal Khan", "Fayyaz Butt", "Mohsin Abdulrahman",
        "Vaibhav Wankade", "Rafiullah", "Anshul Dube", "Sankalp Kholia",
        "Pratik Athavale", "Wasim", "Aaryan Khan"
    ],
    "Pakistan": [
        "Babar Azam", "Muhammad Amir", "Fakhar Zaman", "Shadab Khan",
        "Shaheen Afridi", "Haris Rauf", "Imad Wasim", "Mohammad Hasnain",
        "Iftikhar Ahmed", "Asif Ali", "Haider Ali", "Abdullah Shafique",
        "Saud Shakeel", "Mohammad Rizwan", "Saim Ayub"
    ],
    "South Africa": [
        "Reeza Hendricks", "Aiden Markram", "Heinrich Klaasen", "David Miller",
        "Rilee Rossouw", "Marco Jansen", "Lungi Ngidi", "Anrich Nortje",
        "Tabraiz Shamsi", "Bjorn Fortuin", "Donovan Ferreira", "Tristan Stubbs",
        "Wiaan Mulder", "Kyle Verreynne", "Onke Nyaku"
    ],
    "Sri Lanka": [
        "Dasun Shanaka", "Angelo Mathews", "Dhananjaya de Silva", "Dimuth Karunaratne",
        "Pathum Nissanka", "Danushka Gunathilaka", "Charith Asalanka", "Jeffrey Vandersay",
        "Maheesh Theekshana", "Dilshan Madushanka", "Wanindu Hasaranga", "Asela Gunaratne",
        "Nuwanidu Fernando", "Kamindu Mendis", "Niroshan Dickwella"
    ],
    "UAE": [
        "Muhammad Waseem", "Rameez Raja Junior", "Ahmed Raza", "Chirag Suri",
        "CP Rizwan", "Rohan Mustafa", "Basil Hameed", "Aryan Lakra",
        "Ali Naseer", "Fahad Alhashmi", "Kamran Daud", "Aayan Khan",
        "Vriitya Aravind", "Aaryan Khan", "Zahoor Khan"
    ],
    "USA": [
        "Aaron Jones", "Steven Taylor", "Andries Gous", "Ali Khan",
        "Corey Anderson", "Sanjay Krishnamurthi", "Nosthush Kenjige", "Jaskaran Malhi",
        "Paramvir Singh", "Nicholas Kimble", "Ian Holland", "Monank Patel",
        "Darren Bravo", "Jaskaran Singh", "Norman Grimmett"
    ],
    "West Indies": [
        "Nicholas Pooran", "Rovman Powell", "Andre Russell", "Roston Chase",
        "Shimron Hetmyer", "Evin Lewis", "Romesh Shepherd", "Alzarri Joseph",
        "Obed McCoy", "Gudakesh Motie", "Jason Holder", "Chris Gayle",
        "Sunil Narine", "Darren Bravo", "Odean Smith"
    ],
    "Zimbabwe": [
        "Craig Ervine", "Ryan Burl", "Luke Jongwe", "Tendai Chisoro",
        "Regis Chakabva", "Sean Williams", "Sikandar Raza", "Blessing Muzarabani",
        "Tinashe Kamunhukamwe", "Victor Nyauchi", "Innocent Kaia", "Dion Myers",
        "Wessly Madhevere", "Brandon Mavuta", "Jemi Mwanangi"
    ]
}

POSITIONS = ["Batsman", "Bowler", "All-rounder", "Wicket Keeper"]

def generate_price():
    """
    Generate a realistic player price with distribution:
    - 60% of players: 6-10M (most common)
    - 20% of players: 4-6M (budget/backup)
    - 20% of players: 10-15M (premium/stars)
    """
    rand = random.random()
    
    if rand < 0.60:
        # Majority: 6-10 million
        return random.randint(60, 100) * 100000  # 6.0M to 10.0M
    elif rand < 0.80:
        # Budget players: 4-6 million
        return random.randint(40, 60) * 100000  # 4.0M to 6.0M
    else:
        # Premium players: 10-15 million
        return random.randint(100, 150) * 100000  # 10.0M to 15.0M

def generate_players():
    """Generate player data for all countries"""
    players = []
    player_id = 1
    
    for country, names in PLAYERS_DB.items():
        for name in names:
            position = random.choice(POSITIONS)
            price = generate_price()
            
            players.append({
                "id": player_id,
                "name": name,
                "country": country,
                "position": position,
                "price": price
            })
            player_id += 1
    
    return players

def main():
    """Generate and save player data"""
    print("Generating player data with realistic pricing...")
    print("Price range: 4M - 15M")
    print("Distribution: 60% in 6-10M range, 20% in 4-6M, 20% in 10-15M")
    
    players = generate_players()
    
    # Calculate price statistics
    prices = [p["price"] for p in players]
    min_price = min(prices)
    max_price = max(prices)
    avg_price = sum(prices) / len(prices)
    
    print(f"\nGenerated {len(players)} players")
    print(f"Min price: ${min_price/1000000:.1f}M")
    print(f"Max price: ${max_price/1000000:.1f}M")
    print(f"Avg price: ${avg_price/1000000:.1f}M")
    
    # Count distribution
    budget = len([p for p in players if p["price"] < 6000000])
    mid = len([p for p in players if 6000000 <= p["price"] <= 10000000])
    premium = len([p for p in players if p["price"] > 10000000])
    
    print(f"\nPrice Distribution:")
    print(f"Budget (4-6M): {budget} players ({budget/len(players)*100:.1f}%)")
    print(f"Mid (6-10M): {mid} players ({mid/len(players)*100:.1f}%)")
    print(f"Premium (10-15M): {premium} players ({premium/len(players)*100:.1f}%)")
    
    # Create data structure
    data = {
        "players": players,
        "leagues": []
    }
    
    # Save to file
    with open('data.json', 'w') as f:
        json.dump(data, f, indent=2)
    
    print("\n✓ Player data saved to data.json")

if __name__ == "__main__":
    main()
