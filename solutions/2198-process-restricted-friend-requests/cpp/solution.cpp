#include <vector>
#include <numeric>

using namespace std;

class Solution {
private:
    vector<int> parent;

    int find(int x) {
        if (parent[x] != x) {
            parent[x] = find(parent[x]);
        }
        return parent[x];
    }

public:
    vector<bool> friendRequests(int n, vector<vector<int>>& restrictions, vector<vector<int>>& requests) {
        parent.resize(n);
        iota(parent.begin(), parent.end(), 0);

        vector<bool> result;
        result.reserve(requests.size());

        for (const auto& req : requests) {
            int ru = find(req[0]);
            int rv = find(req[1]);

            if (ru == rv) {
                result.push_back(true);
                continue;
            }

            bool valid = true;
            for (const auto& res : restrictions) {
                int rx = find(res[0]);
                int ry = find(res[1]);

                if ((rx == ru && ry == rv) || (rx == rv && ry == ru)) {
                    valid = false;
                    break;
                }
            }

            if (valid) {
                parent[ru] = rv;
            }
            result.push_back(valid);
        }

        return result;
    }
};