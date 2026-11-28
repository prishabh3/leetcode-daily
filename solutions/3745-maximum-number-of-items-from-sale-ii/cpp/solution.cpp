#include <vector>
#include <algorithm>

using namespace std;

class Solution {
public:
    long long maximumSaleItems(vector<vector<int>>& items, int budget) {
        int n = items.size();
        
        // Count frequency of each factor (1 <= factor_i <= n)
        vector<int> freq(n + 1, 0);
        long long min_price = 2e9;
        for (const auto& item : items) {
            freq[item[0]]++;
            min_price = min(min_price, static_cast<long long>(item[1]));
        }
        
        // mult_count[f] = total items whose factor is a multiple of f
        vector<int> mult_count(n + 1, 0);
        for (int f = 1; f <= n; ++f) {
            if (freq[f] == 0) continue;
            for (int m = f; m <= n; m += f) {
                mult_count[f] += freq[m];
            }
        }
        
        // Store {price, count} batches for all bonus-generating copies (each yields 2 copies)
        vector<pair<long long, long long>> batches;
        batches.reserve(n);
        for (const auto& item : items) {
            int f = item[0];
            long long p = item[1];
            long long free_cap = mult_count[f] - 1; // Exclude item i itself
            if (free_cap > 0 && p <= budget) {
                batches.push_back({p, free_cap});
            }
        }
        
        // Sort batches by price ascending
        sort(batches.begin(), batches.end());
        
        // Baseline: buy 0 bonus copies, spend entire budget on the single cheapest item
        long long rem_budget = budget;
        long long bonus_bought = 0;
        long long ans = rem_budget / min_price;
        
        for (const auto& [p, cap] : batches) {
            if (rem_budget < p) break;
            
            // Buy as many bonus copies from this batch as we can afford
            long long can_buy = min(cap, rem_budget / p);
            rem_budget -= can_buy * p;
            bonus_bought += can_buy;
            
            // Evaluate total copies after buying all 'can_buy' copies from this batch
            // (Since 2 * p >= p and for p < 2 * min_price buying more bonus copies is always better or equal,
            // checking the full batch maxes out the gain at this price tier)
            long long total_copies = 2LL * bonus_bought + (rem_budget / min_price);
            ans = max(ans, total_copies);
        }
        
        return ans;
    }
};