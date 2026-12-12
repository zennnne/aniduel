import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
"""#107: the chance test for Favourite crew, real vs Gaps shuffled across Franchises."""
import json
from card import *
users = json.load(open("users.json"))
big = [k for k in users if (c := Card(load(k))).ok and c.n >= 150]
for zt in (2.0, 2.5, 3.0):
    real = null = 0
    for k in big:
        for seed in [None] + list(range(10)):
            c = Card(load(k), shuffle_seed=seed, p=dict(crew_roles=("director","music","writer"), crew_z=zt, crew_max=99))
            n = len(c.crew()[0])
            if seed is None: real += n
            else: null += n / 10
    print(zt, "real", real, "null", round(null, 1), f"noise {null/real:.0%}")
