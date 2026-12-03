#include <vector>
#include <queue>

using namespace std;

class Solution {
private:
    vector<int> topoSort(const vector<vector<int>>& adj, vector<int>& indegree, int totalNodes) {
        queue<int> q;
        for (int i = 0; i < totalNodes; ++i) {
            if (indegree[i] == 0) {
                q.push(i);
            }
        }

        vector<int> order;
        order.reserve(totalNodes);
        while (!q.empty()) {
            int u = q.front();
            q.pop();
            order.push_back(u);

            for (int v : adj[u]) {
                if (--indegree[v] == 0) {
                    q.push(v);
                }
            }
        }

        return static_cast<int>(order.size()) == totalNodes ? order : vector<int>{};
    }

public:
    vector<int> sortItems(int n, int m, vector<int>& group, vector<vector<int>>& beforeItems) {
        // Assign unique group IDs to ungrouped items (group[i] == -1)
        int groupId = m;
        for (int i = 0; i < n; ++i) {
            if (group[i] == -1) {
                group[i] = groupId++;
            }
        }

        vector<vector<int>> itemAdj(n);
        vector<int> itemIndegree(n, 0);

        vector<vector<int>> groupAdj(groupId);
        vector<int> groupIndegree(groupId, 0);

        // Build both the item-level and group-level DAGs
        for (int curr = 0; curr < n; ++curr) {
            for (int prev : beforeItems[curr]) {
                itemAdj[prev].push_back(curr);
                itemIndegree[curr]++;

                if (group[prev] != group[curr]) {
                    groupAdj[group[prev]].push_back(group[curr]);
                    groupIndegree[group[curr]]++;
                }
            }
        }

        // Topologically sort both graphs
        vector<int> itemOrder = topoSort(itemAdj, itemIndegree, n);
        vector<int> groupOrder = topoSort(groupAdj, groupIndegree, groupId);

        if (itemOrder.empty() || groupOrder.empty()) {
            return {};
        }

        // Group the sorted items while preserving their internal topological order
        vector<vector<int>> groupedItems(groupId);
        for (int item : itemOrder) {
            groupedItems[group[item]].push_back(item);
        }

        // Assemble final answer following the topological order of groups
        vector<int> result;
        result.reserve(n);
        for (int grp : groupOrder) {
            for (int item : groupedItems[grp]) {
                result.push_back(item);
            }
        }

        return result;
    }
};