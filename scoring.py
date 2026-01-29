"""
T20 Fantasy Scoring System
Defines all points allocation rules for player performances
"""

SCORING_RULES = {
    "BATTING": {
        "runs_per_run": 1,
        "boundary_bonus": 1,  # 1 extra point for every 4
        "six_bonus": 2,  # 2 extra points for every 6
        "fifty_bonus": 10,
        "thirty_bonus": 5,
        "duck_penalty": -5,
        "fifty_threshold": 50,
        "thirty_threshold": 30
    },
    "BOWLING": {
        "points_per_wicket": 25,
        "maiden_over_bonus": 5,
        "two_wicket_bonus": 5,
        "three_wicket_bonus": 10,
        "zero_conceded_bonus": 5,
    },
    "FIELDING": {
        "catch": 10,
        "stumping": 15,
        "runout_direct": 10
    }
}


def calculate_batting_points(runs, boundaries, sixes, duck=False):
    """Calculate points for batting performance"""
    if duck:
        return SCORING_RULES["BATTING"]["duck_penalty"]
    
    points = runs * SCORING_RULES["BATTING"]["runs_per_run"]
    points += boundaries * SCORING_RULES["BATTING"]["boundary_bonus"]
    points += sixes * SCORING_RULES["BATTING"]["six_bonus"]
    
    if runs >= SCORING_RULES["BATTING"]["fifty_threshold"]:
        points += SCORING_RULES["BATTING"]["fifty_bonus"]
    elif runs >= SCORING_RULES["BATTING"]["thirty_threshold"]:
        points += SCORING_RULES["BATTING"]["thirty_bonus"]
    
    return points


def calculate_bowling_points(wickets, maidens, runs_conceded):
    """Calculate points for bowling performance"""
    points = wickets * SCORING_RULES["BOWLING"]["points_per_wicket"]
    points += maidens * SCORING_RULES["BOWLING"]["maiden_over_bonus"]
    
    if wickets >= 3:
        points += SCORING_RULES["BOWLING"]["three_wicket_bonus"]
    elif wickets == 2:
        points += SCORING_RULES["BOWLING"]["two_wicket_bonus"]
    
    if runs_conceded == 0 and wickets > 0:
        points += SCORING_RULES["BOWLING"]["zero_conceded_bonus"]
    
    return points


def calculate_fielding_points(catches, stumpings, runouts):
    """Calculate points for fielding performance"""
    points = catches * SCORING_RULES["FIELDING"]["catch"]
    points += stumpings * SCORING_RULES["FIELDING"]["stumping"]
    points += runouts * SCORING_RULES["FIELDING"]["runout_direct"]
    
    return points


def calculate_total_points(player_stats):
    """
    Calculate total fantasy points for a player
    
    player_stats format:
    {
        'name': str,
        'runs': int,
        'boundaries': int,
        'sixes': int,
        'duck': bool,
        'wickets': int,
        'maidens': int,
        'runs_conceded': int,
        'catches': int,
        'stumpings': int,
        'runouts': int
    }
    """
    batting_pts = calculate_batting_points(
        player_stats.get('runs', 0),
        player_stats.get('boundaries', 0),
        player_stats.get('sixes', 0),
        player_stats.get('duck', False)
    )
    
    bowling_pts = calculate_bowling_points(
        player_stats.get('wickets', 0),
        player_stats.get('maidens', 0),
        player_stats.get('runs_conceded', 0)
    )
    
    fielding_pts = calculate_fielding_points(
        player_stats.get('catches', 0),
        player_stats.get('stumpings', 0),
        player_stats.get('runouts', 0)
    )
    
    total = batting_pts + bowling_pts + fielding_pts
    
    return {
        'batting_points': batting_pts,
        'bowling_points': bowling_pts,
        'fielding_points': fielding_pts,
        'total_points': max(0, total)  # Ensure no negative scores
    }
