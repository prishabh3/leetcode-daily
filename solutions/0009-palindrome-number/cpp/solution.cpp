class Solution {
public:
    bool isPalindrome(int x) {
        // Negative numbers and non-zero numbers ending in 0 cannot be palindromes
        if (x < 0 || (x % 10 == 0 && x != 0)) {
            return false;
        }
        
        int reversed_half = 0;
        while (x > reversed_half) {
            reversed_half = reversed_half * 10 + (x % 10);
            x /= 10;
        }
        
        // Check both even-length (x == reversed_half) and odd-length (x == reversed_half / 10)
        return x == reversed_half || x == reversed_half / 10;
    }
};