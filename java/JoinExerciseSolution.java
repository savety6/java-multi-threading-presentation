import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

/** Solution. Run: java JoinExerciseSolution.java */
public class JoinExerciseSolution {

    static void doWork() {
        String name = Thread.currentThread().getName();
        long ms = ThreadLocalRandom.current().nextLong(1000, 3000);
        System.out.println(name + " started (" + ms + " ms of work)");
        try {
            Thread.sleep(ms);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return;
        }
        System.out.println(name + " finished");
    }

    public static void main(String[] args) throws InterruptedException {
        long start = System.currentTimeMillis();

        List<Thread> workers = new ArrayList<>();
        for (int i = 1; i <= 3; i++) {
            Thread t = new Thread(JoinExerciseSolution::doWork, "worker-" + i);
            workers.add(t);
            t.start();                 // start ALL first…
        }

        for (Thread t : workers) {
            t.join();                  // …then wait for each one
        }

        // ≈ the slowest worker (MAX), not the sum, because they ran in parallel
        System.out.println("main: All done in " + (System.currentTimeMillis() - start) + " ms");
    }
}
