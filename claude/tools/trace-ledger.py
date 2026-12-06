import os
import sys

os.execvp("bun", ["bun", os.path.join(os.path.dirname(os.path.abspath(__file__)), "trace-ledger.ts"), *sys.argv[1:]])
