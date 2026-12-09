#include <string>
#include <vector>

using namespace std;

class Solution {
public:
    bool matchReplacement(string s, string sub, vector<vector<char>>& mappings) {
        bool can_replace[128][128] = {false};
        
        // Every character can match itself (0 replacements)
        for (int c = 0; c < 128; ++c) {
            can_replace[c][c] = true;
        }
        
        // Record allowed single-step replacements
        for (const auto& m : mappings) {
            can_replace[stati