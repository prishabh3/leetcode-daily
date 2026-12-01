#include <numeric>
#include <algorithm>

using namespace std;

class Solution {
public:
    int nthUglyNumber(int n, int a, int b, int c) {
        long long la = a, lb = b, lc = c;
        
        // Precompute pairwise and triple LCMs in 64-bit integers to avoid overflow
        long long ab = lcm(la, lb);
        long long bc = lcm(lb, lc);
        long long ac = lcm(la, lc);
        long long abc = lcm(ab, lc);
        
        auto count_ugly = [&](long long x) -> long long {
            return (x / la) + (x / lb) + (x / lc)
                 - (x / ab) - (x / bc) - (x / ac)
                 + (x / abc);
        };
        
        long long low = 1, high = 2e9;
        while (low < high) {
            long long mid = low + (high - low) / 2;
            if (count_ugly(mid) >= n) {
                high = mid;
            } else {
                low = mid + 1;
            }
        }
        
        return static_cast<int>(low);
    }
};