#include <vector>
#include <string>

using namespace std;

class Solution {
public:
    vector<int> findSubtreeSizes(vector<int>& parent, string s) {
        int n = parent.size();
        vector<vector<int>> orig_adj(n);
        for (int i = 1; i < n; ++i) {
            orig_adj[parent[i]].push_back(i);
        }
        
        vector<int> new_parent = parent;
        vector<int> last_seen(26, -1); // Tracks the closest ancestor for each letter 'a'-'z'
        
        // 1. Top-down DFS on the original tree to find new parents
        auto dfs_reparent = [&](auto& self, int u) -> void {
            int char_idx = s[u] - 'a';
            int prev_ancestor = last_seen[char_idx];
            
            // If an ancestor with the same character exists, update new_parent
            if (prev_ancestor != -1) {
                new_parent[u] = prev_ancestor;
            }
            
            // Set current node as the closest ancestor for this character
            last_seen[char_idx] = u;
            
            for (int v : orig_adj[u]) {
                self(self, v);
            }
            
            // Backtrack: restore the state before leaving u's subtree
            last_seen[char_idx] = prev_ancestor;
        };
        
        dfs_reparent(dfs_reparent, 0);
        
        // 2. Build the final tree and compute subtree sizes
        vector<vector<int>> final_adj(n);
        for (int i = 1; i < n; ++i) {
            final_adj[new_parent[i]].push_back(i);
        }
        
        vector<int> answer(n, 1);
        auto dfs_size = [&](auto& self, int u) -> int {
            for (int v : final_adj[u]) {
                answer[u] += self(self, v);
            }
            return answer[u];
        };
        
        dfs_size(dfs_size, 0);
        
        return answer;
    }
};