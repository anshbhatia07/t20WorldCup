#!/usr/bin/env python3
"""
Reorganize player_points.xlsx to have separate sheets for each country/team,
sorted by position (Batsman, Wicket Keeper, Bowler, All-rounder).
Includes game columns for match tracking.

T20 World Cup 2026 format:
- 4 groups of 5 teams (round-robin): 4 games per team
- Super Eight phase (top 2 from each group): 3 games per team
- Semi-finals & Final: 2 games max
Total: Up to 9 games per team across 55 matches
"""

import json
import pandas as pd
from openpyxl import Workbook
from openpyxl.utils.dataframe import dataframe_to_rows

# Load players from data.json
with open('data.json', 'r') as f:
    data = json.load(f)

players = data.get('players', [])

# Group players by country
players_by_country = {}
for player in players:
    country = player.get('country', 'Unknown')
    if country not in players_by_country:
        players_by_country[country] = []
    players_by_country[country].append(player)

# Define position order
position_order = {'Batsman': 1, 'Wicket Keeper': 2, 'Bowler': 3, 'All-rounder': 4}

# Create Excel workbook with pandas ExcelWriter
excel_path = 'player_points.xlsx'
with pd.ExcelWriter(excel_path, engine='openpyxl') as writer:
    for country in sorted(players_by_country.keys()):
        # Sort players by position, then by name
        sorted_players = sorted(
            players_by_country[country],
            key=lambda p: (position_order.get(p.get('position', 'All-rounder'), 5), p.get('name', ''))
        )
        
        # Create columns: Player Name, Position, Points, Game 1-9
        data_dict = {
            'Player Name': [p.get('name', '') for p in sorted_players],
            'Position': [p.get('position', '') for p in sorted_players],
            'Points': [0] * len(sorted_players),
        }
        
        # Add game columns (Game 1 through Game 9)
        for game_num in range(1, 10):
            data_dict[f'Game {game_num}'] = [0] * len(sorted_players)
        
        df = pd.DataFrame(data_dict)
        df.to_excel(writer, sheet_name=country, index=False)

print(f"✓ Reorganized player_points.xlsx with {len(players_by_country)} sheets")
print(f"✓ Players sorted by position: Batsman → Wicket Keeper → Bowler → All-rounder")
print(f"✓ Columns: Player Name | Position | Points | Game 1-9")
print(f"✓ Game columns for T20 World Cup 2026 (55 matches)")
print(f"✓ Countries: {', '.join(sorted(players_by_country.keys()))}")
print(f"✓ Edit points and game performance in each sheet and use 'Refresh Points' to sync")
