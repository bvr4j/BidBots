import pygame
import requests
import threading
import math
import random

# --- CLOUD CONFIGURATION ---
API_URL = "https://bidbots.onrender.com/telemetry"
WAREHOUSE_ID = "8cee5e2b-17b8-4e63-ab7e-3a277a5a16f3" 

# --- PYGAME SETUP ---
pygame.init()
WIDTH, HEIGHT = 900, 700
screen = pygame.display.set_mode((WIDTH, HEIGHT))
pygame.display.set_caption("BidBots AMR - Advanced Swarm Intelligence")
clock = pygame.time.Clock()

# --- FONTS & COLORS ---
pygame.font.init()
font_sm = pygame.font.SysFont("Consolas", 12, bold=True)
font_lg = pygame.font.SysFont("Consolas", 14, bold=True)

BG_COLOR = (15, 23, 42)
GRID_COLOR = (30, 41, 59)
ROBOT_COLOR = (59, 130, 246)
LIDAR_COLOR = (56, 189, 248)
PICKUP_COLOR = (245, 158, 11)   
DROPOFF_COLOR = (16, 185, 129)  
CHARGE_COLOR = (236, 72, 153)   
TEXT_COLOR = (241, 245, 249)

# --- WAREHOUSE LAYOUT ---
PICKUP_ZONES = [
    {"name": "RACK A1", "x": 150, "y": 150},
    {"name": "RACK A2", "x": 150, "y": 450},
    {"name": "RACK B1", "x": 750, "y": 150},
    {"name": "RACK B2", "x": 750, "y": 450}
]

# NEW: Multiple Dispatch Docks spreading out the traffic
DROPOFF_ZONES = [
    {"name": "DOCK NORTH", "x": 450, "y": 200},
    {"name": "DOCK SOUTH", "x": 450, "y": 400}
]

CHARGING_ZONES = [
    {"name": "CHARGE PAD 1", "x": 300, "y": 600},
    {"name": "CHARGE PAD 2", "x": 450, "y": 600},
    {"name": "CHARGE PAD 3", "x": 600, "y": 600}
]

def send_telemetry(robot_id, x, y, state, battery):
    db_status = "idle"
    if state in ["TO_PICKUP", "TO_DROPOFF", "TO_CHARGE"]:
        db_status = "in_transit"
    elif state == "CHARGING":
        db_status = "charging"

    payload = {
        "robot_id": robot_id,
        "warehouse_id": WAREHOUSE_ID,
        "battery_level": battery,
        "current_x": round(x / 40.0, 2),
        "current_y": round(y / 40.0, 2),
        "status": db_status
    }
    try:
        requests.post(API_URL, json=payload, timeout=2)
    except:
        pass 

def draw_grid(surface):
    for x in range(0, WIDTH, 50):
        pygame.draw.line(surface, GRID_COLOR, (x, 0), (x, HEIGHT))
    for y in range(0, HEIGHT, 50):
        pygame.draw.line(surface, GRID_COLOR, (0, y), (WIDTH, y))

class Robot:
    def __init__(self, r_id, start_x, start_y):
        self.id = r_id
        self.x = start_x
        self.y = start_y
        self.speed = 2.0
        self.target = None
        self.state = "IDLE"
        self.pause_timer = 0
        self.battery = 100 

    def move(self, all_bots):
        if self.pause_timer > 0:
            self.pause_timer -= 1
            if self.pause_timer == 0:
                if self.state == "CHARGING":
                    self.battery = 100
                    self.target = None
                    self.state = "IDLE"
                elif self.state == "TO_PICKUP":
                    # NEW LOGIC: Scan the swarm to find an empty dispatch dock
                    claimed_targets = [b.target["name"] for b in all_bots if b.target and b.id != self.id]
                    available_docks = [d for d in DROPOFF_ZONES if d["name"] not in claimed_targets]
                    
                    if available_docks:
                        self.target = random.choice(available_docks)
                    else:
                        self.target = random.choice(DROPOFF_ZONES) # Fallback if all are busy
                        
                    self.state = "TO_DROPOFF"
                elif self.state == "TO_DROPOFF":
                    self.battery -= random.randint(5, 10) 
                    self.target = None
                    self.state = "IDLE"
            return

        if self.target is None:
            claimed_targets = [b.target["name"] for b in all_bots if b.target and b.id != self.id]
            available_racks = [r for r in PICKUP_ZONES if r["name"] not in claimed_targets]
            
            if self.battery < 30 or len(available_racks) == 0:
                available_chargers = [c for c in CHARGING_ZONES if c["name"] not in claimed_targets]
                if available_chargers:
                    self.target = random.choice(available_chargers)
                else:
                    self.target = CHARGING_ZONES[0] 
                self.state = "TO_CHARGE"
            else:
                self.target = random.choice(available_racks)
                self.state = "TO_PICKUP"

        dx = self.target["x"] - self.x
        dy = self.target["y"] - self.y
        dist = math.hypot(dx, dy)

        if dist > 5:
            self.x += self.speed * (dx / dist)
            self.y += self.speed * (dy / dist)
        else:
            if self.state == "TO_PICKUP" or self.state == "TO_DROPOFF":
                self.pause_timer = 60  
            elif self.state == "TO_CHARGE":
                self.pause_timer = 180 
                self.state = "CHARGING"

    def draw(self, surface):
        if self.target is not None:
            pygame.draw.line(surface, (50, 70, 100), (self.x, self.y), (self.target["x"], self.target["y"]), 1)
        
        pygame.draw.circle(surface, (10, 15, 25), (int(self.x) + 4, int(self.y) + 4), 16)
        pygame.draw.circle(surface, ROBOT_COLOR, (int(self.x), int(self.y)), 16)
        pygame.draw.circle(surface, (255, 255, 255), (int(self.x), int(self.y)), 6)
        pygame.draw.circle(surface, LIDAR_COLOR, (int(self.x), int(self.y)), 3)

        label = font_sm.render(f"{self.id} [{self.battery}%]", True, TEXT_COLOR)
        surface.blit(label, (self.x - 30, self.y - 35))

bots = [
    Robot("BOT-001", 300, 600), 
    Robot("BOT-002", 450, 600),
    Robot("BOT-003", 600, 600)
]

running = True
frame_count = 0

while running:
    for event in pygame.event.get():
        if event.type == pygame.QUIT:
            running = False

    screen.fill(BG_COLOR)
    draw_grid(screen)

    for zone in PICKUP_ZONES:
        rect = pygame.Rect(zone["x"] - 30, zone["y"] - 30, 60, 60)
        pygame.draw.rect(screen, PICKUP_COLOR, rect, 2, border_radius=5)
        text = font_lg.render(zone["name"], True, PICKUP_COLOR)
        screen.blit(text, (zone["x"] - 25, zone["y"] - 50))

    # Draw Multiple Dispatch Docks
    for dock in DROPOFF_ZONES:
        dock_rect = pygame.Rect(dock["x"] - 60, dock["y"] - 30, 120, 60)
        pygame.draw.rect(screen, DROPOFF_COLOR, dock_rect, 2, border_radius=5)
        dock_text = font_lg.render(dock["name"], True, DROPOFF_COLOR)
        screen.blit(dock_text, (dock["x"] - 35, dock["y"] - 50))

    for zone in CHARGING_ZONES:
        rect = pygame.Rect(zone["x"] - 20, zone["y"] - 20, 40, 40)
        pygame.draw.rect(screen, CHARGE_COLOR, rect, 1, border_radius=20)
        text = font_sm.render(zone["name"], True, CHARGE_COLOR)
        screen.blit(text, (zone["x"] - 45, zone["y"] - 40))

    for bot in bots:
        bot.move(bots)
        bot.draw(screen)

    if frame_count % 60 == 0:
        for bot in bots:
            threading.Thread(target=send_telemetry, args=(bot.id, bot.x, bot.y, bot.state, bot.battery)).start()

    pygame.display.flip()
    clock.tick(60)
    frame_count += 1

pygame.quit()