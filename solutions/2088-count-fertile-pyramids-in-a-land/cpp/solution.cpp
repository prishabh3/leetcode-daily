if (dp[r][c] == 1) {
        int n = dp[0].size();
        int total = 0;

        // Scan bottom-up; edge columns (0 and n - 1) can only ever have height 1
        for (int r = m - 2; r >= 0; --r) {
            for (int c = 1; c < n - 1; ++c) {

class Solution {
private:
    int countStandardPyramids(vector<vector<int>> dp) {
        int m = dp.size();
#include <vector>
#include <algorithm>

using namespace std;