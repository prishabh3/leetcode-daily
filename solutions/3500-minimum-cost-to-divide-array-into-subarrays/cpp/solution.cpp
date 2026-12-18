vector<long long> dp(n + 1, LLONG_MAX);
        dp[n] = 0;
        
        for (int l = n - 1; l >= 0; --l) {
            long long suffixCost = totalCost - prefCost[l];
            for (int r = l; r < n; ++r) {
                long long subCost = prefNums[r + 1] * (prefCost[r + 1] - prefCost[l])
                                  + static_cast<long long>(k) * suffixCost
                                  + dp[r + 1];
                dp[l] = min(dp[l], subCost);
            }
        }
        
        return dp[0];
    }
};