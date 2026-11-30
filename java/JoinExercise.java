import java.util.concurrent.ThreadLocalRandom;

/**
 * Exercise: start 3 worker threads and make main wait for them.
 *
 * TODO 1: create 3 threads (named worker-1..3) that run doWork()
 * TODO 2: start all of them
 * TODO 3: make main wait until all 3 have finished
 * TODO 4: print the total time. Is it the SUM of the work times, or the MAX?
 *
 * Run: java JoinExercise.java
 */
public class JoinExercise {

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

        // TODO 1 + 2: create and start the threads

        // TODO 3: wait for them

        System.out.println("main: All done in " + (System.currentTimeMillis() - start) + " ms");
    }
}
