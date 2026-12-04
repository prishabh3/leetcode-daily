#include <string>

using namespace std;

class Solution {
public:
    int firstMatchingIndex(string s) {
        int n = s.length();
        
        // Check from left to right up to the middle; symmetric pairs beyond n/2 were already checked
        for (int i = 0; i <= n / 2; ++i) {
            if (s[i] == s[n - i - 1]) {
                return i;
            }
        }
        
        return -1;
    }
};