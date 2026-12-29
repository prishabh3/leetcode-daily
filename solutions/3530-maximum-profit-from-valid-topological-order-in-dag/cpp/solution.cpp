for (int mask = 0; mask < totalMasks; ++mask) {
            if (dp[mask] == -1) continue;

            int pos = __builtin_popcount(mask) + 1;
            for (int v = 0; v < n; ++v) {
                if (!(mask & (1 << v)) && (mask & prereq[v]) == prereq[v]) {
                    int nextMask = mask | (1 << v);
                    dp[nextMask] = max(dp[nextMask], dp[mask] + score[v] * pos);
                }
            }
        }

        return dp[totalMasks - 1];
    }
};