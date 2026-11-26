class Solution {
public:
    bool canAliceWin(int n) {
        int remove = 10;
        bool alice_turn = true;
        
        while (n >= remove) {
            n -= remove;
            remove--;
            alice_turn = !alice_turn;
        }
        
        // If it is not Alice's turn when a move fails, Bob lost and Alice wins
        return !alice_turn;
    }
};