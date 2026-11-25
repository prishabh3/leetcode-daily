#include <vector>
#include <numeric>
#include <algorithm>

using namespace std;

class Solution {
public:
    int maxLength(vector<int>& nums) {
        int n = nums.size();
        int max_len = 0;
        
        // Max possible LCM of numbers in [1..10] is 2520; max GCD is 10.
        // Thus lcm * gcd cannot exceed 25200.
        const long long MAX_LIMIT = 25200;
        
        for (int i = 0; i < n; ++i) {
            long long prod = 1;
            long long g = 0;
            long long l = 1;
            
            for (int j = i; j < n; ++j) {
                prod *= nums[j];
                if (prod > MAX_LIMIT) {
                    break;
                }
                
                g = gcd(g, static_cast<long long>(nums[j]));
                l = lcm(l, static_cast<long long>(nums[j]));
                
                if (prod == l * g) {
                    max_len = max(max_len, j - i + 1);
                }
            }
        }
        
        return max_len;
    }
};