#include <vector>
#include <unordered_map>
#include <cstdint>

using namespace std;

class Solution {
public:
    int smallestUniqueSubarray(vector<int>& nums) {
        int n = nums.size();
        
        // Double hashing parameters to avoid collisions
        const long long MOD1 = 1e9 + 7, BASE1 = 1315423911;
        const long long MOD2 = 1e9 + 9, BASE2 = 146527;
        
        vector<long long> p1(n + 1, 1), p2(n + 1, 1);
        vector<long long> h1(n + 1, 0), h2(n + 1, 0);
        
        for (int i = 0; i < n; ++i) {
            p1[i + 1] = (p1[i] * BASE1) % MOD1;
            p2[i + 1] = (p2[i] * BASE2) % MOD2;
            h1[i + 1] = (h1[i] * BASE1 + nums[i]) % MOD1;
            h2[i + 1] = (h2[i] * BASE2 + nums[i]) % MOD2;
        }
        
        auto get_hash = [&](int l, int r) -> uint64_t {
            long long v1 = (h1[r] - (h1[l] * p1[r - l]) % MOD1 + MOD1) % MOD1;
            long long v2 = (h2[r] - (h2[l] * p2[r - l]) % MOD2 + MOD2) % MOD2;
            return (static_cast<uint64_t>(v1) << 32) | static_cast<uint64_t>(v2);
        };
        
        auto has_unique = [&](int len) -> bool {
            unordered_map<uint64_t, int> freq;
            freq.reserve(n - len + 1);
            
            for (int i = 0; i <= n - len; ++i) {
                freq[get_hash(i, i + len)]++;
            }
            for (const auto& [hash_val, count] : freq) {
                if (count == 1) return true;
            }
            return false;
        };
        
        // Binary search on the answer length
        int low = 1, high = n, ans = n;
        while (low <= high) {
            int mid = low + (high - low) / 2;
            if (has_unique(mid)) {
                ans = mid;
                high = mid - 1;
            } else {
                low = mid + 1;
            }
        }
        
        return ans;
    }
};