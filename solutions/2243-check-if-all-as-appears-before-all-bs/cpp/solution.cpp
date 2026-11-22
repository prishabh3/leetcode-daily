#include <string>

using namespace std;

class Solution {
public:
    bool checkString(string s) {
        // If "ba" exists anywhere in the string, an 'a' appears after a 'b'
        return s.find("ba") == string::npos;
    }
};