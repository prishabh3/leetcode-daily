#include <vector>
#include <algorithm>

using namespace std;

class Solution {
public:
    int maximumSaleItems(vector<vector<int>>& items, int budget) {
        const int MAX_F = 1500;
        
        // Count frequency of each factor to compute free copies in O(M log M)
        vector<int> freq(MAX_F + 1, 0);
        int min_price = 1e9;
        for (const auto& item : items) {
            freq[item[0]]++;
            min_price = min(min_price, item[1]);
        }
        
        // mult_count[f] = total items whose factor is a multiple of f
        vector<int> mult_count(MAX_F + 1, 0);
        for (int f = 1; f <= MAX_F; ++f) {
            if (freq[f] == 0) continue;
            for (int m = f; m <= MAX_F; m += f) {
                mult_count[f] += freq[m];
            }
        }
        
        // 0/1 Knapsack for buying at most 1 copy of each item type
        // dp[c] = max copies obtained from first-time purchases costing exactly c
        vector<int> dp(budget + 1, -1);
        dp[0] = 0;
        
        for (const auto& item : items) {
            int f = item[0];
            int p = item[1];
            // Value = 1 purchased copy + (all multiples of f excluding item i itself)
            int val = mult_count[f]; 
            
            for (int c = budget; c >= p; --c) {
                if (dp[c - p] != -1) {
                    dp[c] = max(dp[c], dp[c - p] + val);
                }
            }
        }
        
        // Fill any remaining budget with the single cheapest item
        int ans = 0;
        for (int c = 0; c <= budget; ++c) {
            if (dp[c] != -1) {
                int extra_copies = (budget - c) / min_price;
                ans = max(ans, dp[c] + extra_copies);
            }
        }
        
        return ans;
    }
};