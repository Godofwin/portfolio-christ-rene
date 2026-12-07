# Exemple de reproduction du modèle FIR étudié en OML3.
# Conditions initiales nulles, Python 3 (bibliothèque standard).
x = [3 - n/3 for n in range(20)]
def sample(n):
    return x[n] if 0 <= n < len(x) else 0.0
y = [0.8*sample(n) + 0.2*sample(n-1) - 0.4*sample(n-2)
     for n in range(len(x))]
assert abs(y[0] - 2.4) < 1e-12
for n, value in enumerate(y):
    print(n, round(value, 6))
